<!--
  Fahrplan: „Fahrplan“ und „Events“ des Hubs auf einer Seite, als Liste oder Kalender.
  Routen: #/schedule/changes = was sich geändert hat (ChangesPage), #/schedule, vorgefiltert #/schedule/my | sos | lightning, Eintrag #/schedule/s/<guid>.
  Alle Filter liegen im Filter-Menü (FilterSheet); auf der Seite bleiben nur Suche, Ansicht und Tag.
-->
<script lang="ts">
  import { onDestroy, tick, untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href, replaceRoute } from "$lib/core/router.svelte";
  import { holdAt } from "$lib/core/scroll";
  import { settings, updateSettings } from "$lib/core/settings.svelte";
  import { EVENT_KIND_SHORT, INTERPRETATION } from "$lib/hub/labels";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import { openChanges } from "$lib/schedule/changes.svelte";
  import { favorites, favoritesEnabled, loadFavorites, loadSchedule, scheduleState } from "$lib/schedule/sync.svelte";
  import type { InterpretationType } from "$lib/api/types";
  import { languageName } from "$lib/hub/languages";
  import { personNames } from "$lib/schedule/persons";
  import type { Session } from "$lib/schedule/types";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import ChangesPage from "./ChangesPage.svelte";
  import CalendarView from "./CalendarView.svelte";
  import FilterSheet from "./FilterSheet.svelte";
  import { emptyFilter, filterCount, languagesOf, matchesFilter, NO_ROOM, presetFilter, PRESETS, sameFilter } from "./filter";
  import { dayLabel, shortDay, time } from "./format";
  import SessionDetail from "./SessionDetail.svelte";
  import SessionItem from "./SessionItem.svelte";
  import { ALL_DAYS, view } from "./view.svelte";

  let { params }: { params: string[] } = $props();

  const TITLES: Record<string, { de: string; en: string }> = {
    my: { de: "Mein Fahrplan", en: "My Schedule" },
    sos: { de: "Self-organized Sessions", en: "Self-organized Sessions" },
    lightning: { de: "Lightning Talks", en: "Lightning talks" },
  };
  const eventId = $derived(getEvent(settings.eventId).id);
  const detail = $derived(params[0] === "s" && !!params[1]);
  const changes = $derived(params[0] === "changes");
  /** Eigene Unterseite: Die Filter des Fahrplans bleiben unberührt */
  const sub = $derived(detail || changes);
  const entry = $derived(Object.hasOwn(PRESETS, params[0] ?? "") ? params[0] : "");

  // Einstieg gewechselt (Menü, Link) → dessen Filter setzen. Zurück aus einem Eintrag nicht:
  // dann bleibt alles, wie es war.
  $effect(() => {
    const [ev, e, inSub] = [eventId, entry, sub];
    untrack(() => {
      if (view.eventId !== ev) {
        view.eventId = ev;
        view.entry = null;
      }
      if (inSub || view.entry === e) return;
      view.entry = e;
      view.filter = presetFilter(e);
      view.query = "";
      view.day = view.calDay = ALL_DAYS;
    });
  });
  // Filter von Hand geändert → nicht mehr „Mein Fahrplan“ usw., sondern der allgemeine Fahrplan
  $effect(() => {
    if (sub || !view.entry || view.entry !== entry || sameFilter(view.filter, presetFilter(view.entry))) return;
    untrack(() => {
      view.entry = "";
      replaceRoute("schedule");
    });
  });

  // Laden nur bei Wechsel der Veranstaltung: Die Ladefunktionen lesen und schreiben selbst
  // Zustand – ohne untrack würde der Effekt sich endlos selbst neu auslösen.
  $effect(() => {
    const id = eventId;
    untrack(() => {
      void loadSchedule(id);
      void loadFavorites(id);
    });
  });

  // Uhr für „läuft“/„vorbei“ – jede Minute aktualisieren
  let now = $state(Date.now());
  const clock = setInterval(() => (now = Date.now()), 60_000);
  onDestroy(() => clearInterval(clock));

  const sched = $derived(scheduleState.eventId === eventId ? scheduleState.schedule : null);
  const tz = $derived(sched?.timeZone ?? "Europe/Berlin");
  const calendar = $derived(settings.scheduleView === "calendar");
  /** Veranstaltung vorbei → Liste zeigt alles statt nichts */
  const over = $derived(!!sched && sched.sessions.every((s) => s.endMs <= now));
  /** Ist schon etwas (aber nicht alles) vorbei? Dann heißt die Auswahl „Ab jetzt“ statt „Alle“. */
  const running = $derived(!!sched && !over && sched.sessions.some((s) => s.endMs <= now));
  const today = $derived(sched?.days.find((d) => now >= d.startMs && now < d.endMs)?.index);
  /** Gezeigter Tag; der Kalender braucht immer einen */
  const day = $derived.by(() => {
    if (!calendar || view.day !== ALL_DAYS) return view.day;
    const last = sched?.days.find((d) => d.index === view.calDay)?.index;
    return last ?? today ?? sched?.days[0]?.index ?? 0;
  });

  /** Noch nicht angesehene Änderungen (Zahl am Symbol) */
  const unseen = $derived(openChanges().length);

  /** Aktualisieren läuft von selbst. Erst wenn es länger nicht klappt, steht es da – mit Knopf. */
  const OUTDATED_MS = 60 * 60_000;
  const outdated = $derived(!!sched && !!scheduleState.error && now - (scheduleState.fetchedAt ?? 0) > OUTDATED_MS);

  // --- Filter ---
  let filterOpen = $state(false);
  const active = $derived(filterCount(view.filter));
  const colors = $derived(
    new Map([...(hubMeta.eventId === eventId ? hubMeta.tracks : []), ...(sched?.tracks ?? [])].filter((x) => x.color && CSS.supports("color", x.color)).map((x) => [x.name, x.color!])),
  );
  const trackColor = (name: string) => colors.get(name);
  // Nur anbieten, was es im Fahrplan auch gibt
  const tracks = $derived.by(() => {
    const used = new Set(sched?.sessions.map((s) => s.track).filter(Boolean));
    const known = (sched?.tracks ?? []).map((x) => x.name).filter((n) => used.delete(n));
    return [...known, ...[...used].sort((a, b) => a.localeCompare(b))].map((name) => ({ name, color: trackColor(name) }));
  });
  const byName = (a: string, b: string) => languageName(a).localeCompare(languageName(b));
  const languages = $derived([...new Set(sched?.sessions.flatMap(languagesOf))].sort(byName));
  const offered = $derived((sched?.sessions ?? []).flatMap((s) => s.interpretations ?? []));
  const interpretations = $derived([...new Set(offered.map((i) => i.language))].sort(byName));
  const interpretationTypes = $derived((Object.keys(INTERPRETATION) as InterpretationType[]).filter((k) => offered.some((i) => i.type === k)));

  // Suchwörter nur einmal aufbereiten, Suchtext je Eintrag merken – sonst wird bei jedem
  // Tastendruck für jeden Eintrag alles neu zusammengebaut.
  const words = $derived(view.query.trim().toLowerCase().split(/\s+/).filter(Boolean));
  const favoriteSet = $derived(new Set(view.filter.favorites && favoritesEnabled() ? favorites.ids : []));
  const haystacks = new WeakMap<Session, string>();
  function haystack(s: Session): string {
    let h = haystacks.get(s);
    if (h === undefined) {
      h = `${s.title} ${s.subtitle} ${personNames(s).join(" ")} ${s.track} ${s.room} ${s.tags?.join(" ") ?? ""}`.toLowerCase();
      haystacks.set(s, h);
    }
    return h;
  }
  const matching = $derived(
    (sched?.sessions ?? []).filter((s) => {
      if (day === ALL_DAYS ? !over && s.endMs <= now : s.day !== day) return false;
      if (!matchesFilter(s, view.filter, favoriteSet)) return false;
      return !words.length || words.every((w) => haystack(s).includes(w));
    }),
  );
  const count = $derived(matching.length);
  const withoutRoom = $derived(calendar ? matching.filter((s) => !s.room).length : 0);

  /** Gesetzte Filter als Marken zum Entfernen */
  const chips = $derived.by(() => {
    const f = view.filter;
    const out: { key: string; label: string; remove: () => void }[] = [];
    if (f.favorites) out.push({ key: "favorites", label: t({ de: "Favoriten", en: "Favourites" }), remove: () => (f.favorites = false) });
    for (const k of f.kinds) out.push({ key: `kind:${k}`, label: t(EVENT_KIND_SHORT[k] ?? k), remove: () => (f.kinds = f.kinds.filter((x) => x !== k)) });
    for (const k of f.tracks) out.push({ key: `track:${k}`, label: k, remove: () => (f.tracks = f.tracks.filter((x) => x !== k)) });
    if (f.recorded)
      out.push({
        key: "recorded",
        label: f.recorded === "yes" ? t({ de: "Aufgezeichnet", en: "Recorded" }) : t({ de: "Nicht aufgezeichnet", en: "Not recorded" }),
        remove: () => (f.recorded = ""),
      });
    for (const k of f.languages) out.push({ key: `lang:${k}`, label: languageName(k), remove: () => (f.languages = f.languages.filter((x) => x !== k)) });
    const live = t({ de: "Übersetzung:", en: "Translation:" });
    for (const k of f.interpretations)
      out.push({ key: `int:${k}`, label: `${live} ${languageName(k)}`, remove: () => (f.interpretations = f.interpretations.filter((x) => x !== k)) });
    for (const k of f.interpretationTypes)
      out.push({ key: `inttype:${k}`, label: `${live} ${t(INTERPRETATION[k].label)}`, remove: () => (f.interpretationTypes = f.interpretationTypes.filter((x) => x !== k)) });
    if (f.room) out.push({ key: "room", label: f.room === NO_ROOM ? t({ de: "Ohne Raum", en: "No room" }) : f.room, remove: () => (f.room = "") });
    return out;
  });
  const reset = () => (view.filter = emptyFilter());

  // Gewählten Tag in der Leiste sichtbar halten (schmale Bildschirme, große Schrift)
  let daysEl: HTMLElement | undefined = $state();
  $effect(() => {
    void day;
    const chip = daysEl?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (daysEl && chip) daysEl.scrollLeft = chip.offsetLeft - daysEl.offsetLeft - 48;
  });

  // --- Liste --- (lange Listen in Schritten aufbauen)
  const PAGE_SIZE = 100;
  $effect(() => {
    // Andere Auswahl → wieder von vorn; dieselbe (zurück aus einem Eintrag) behält ihre Länge
    const selection = JSON.stringify([eventId, view.query, view.filter, day]);
    untrack(() => {
      if (view.limitFor === selection) return;
      view.limitFor = selection;
      view.limit = PAGE_SIZE;
    });
  });
  const limit = $derived(view.limit || PAGE_SIZE);
  const groups = $derived.by(() => {
    const out: { label: string; ms: number; items: Session[] }[] = [];
    if (calendar) return out;
    for (const s of matching.slice(0, limit)) {
      const last = out[out.length - 1];
      if (last && last.ms === s.startMs) last.items.push(s);
      else out.push({ label: `${day === ALL_DAYS ? dayLabel(s.startMs, tz) + " " : ""}${time(s.startMs, tz)}`, ms: s.startMs, items: [s] });
    }
    return out;
  });

  // --- Wechsel zwischen Liste und Kalender ---
  // Die Stelle geht mit: Man landet bei derselben Uhrzeit. Hat man sich in der anderen Ansicht
  // nicht bewegt, geht es genau dorthin zurück, wo man war. Gilt, solange der Fahrplan offen ist.
  interface Spot {
    href: string;
    top: number;
    s: Session;
  }
  let listEl: HTMLElement | undefined = $state();
  let calendarView: CalendarView | undefined = $state();
  let calendarStart = $state.raw<number | "restore" | undefined>(undefined);
  /** Wo die letzte Umschaltung gelandet ist (spot null = Anfang der Liste) */
  let inList: { day: number; spot: Spot | null } | null = null;
  let inCalendar: { day: number } | null = null;

  /** Unterkante von oberer Leiste und mitlaufender Uhrzeit */
  function listTop(): number {
    const h = listEl?.querySelector<HTMLElement>("h2.time");
    return h ? parseFloat(getComputedStyle(h).top) + h.offsetHeight : 0;
  }
  /** Oberster Eintrag, der ganz zu sehen ist; null = die Liste steht am Anfang */
  function listSpot(): Spot | null {
    const edge = listTop();
    if (!listEl || listEl.getBoundingClientRect().top >= edge - 1) return null;
    for (const a of listEl.querySelectorAll<HTMLElement>("li a.body")) {
      const { top } = a.getBoundingClientRect();
      const link = a.getAttribute("href")!;
      if (top < edge - 1) continue;
      const s = matching.find((x) => href("schedule", "s", x.guid) === link);
      return s ? { href: link, top, s } : null;
    }
    return null;
  }
  const linkIn = (link: string) => [...(listEl?.querySelectorAll("li a.body") ?? [])].find((a) => a.getAttribute("href") === link);

  async function showCalendar() {
    if (calendar) return;
    const spot = listSpot();
    const same = inList && inList.day === view.day && inList.spot?.href === spot?.href && Math.abs((inList.spot?.top ?? 0) - (spot?.top ?? 0)) < 4;
    if (same && inCalendar) calendarStart = "restore";
    else {
      calendarStart = spot?.s.startMs;
      view.calDay = spot?.s.day ?? ALL_DAYS;
    }
    inList = { day: view.day, spot };
    void updateSettings({ scheduleView: "calendar" });
    await tick();
    inCalendar = { day };
    calendarStart = undefined;
  }

  async function showList() {
    if (!calendar) return;
    const pos = calendarView?.position();
    const back = !pos?.moved && (!inCalendar || inCalendar.day === day);
    const spot = back && inList?.day === view.day ? inList.spot : null;
    if (view.day === ALL_DAYS) view.calDay = day;
    void updateSettings({ scheduleView: "list" });
    await tick();
    let target = spot && matching.some((s) => s.guid === spot.s.guid) ? spot : null;
    if (!back && pos) {
      const s = matching.find((x) => x.startMs >= pos.ms) ?? matching.at(-1);
      // Der erste Eintrag heißt: ganz an den Anfang
      if (s && s !== matching[0]) target = { href: href("schedule", "s", s.guid), top: listTop(), s };
    }
    if (target) {
      const { href: link, top, s } = target;
      const needed = matching.indexOf(s) + PAGE_SIZE / 2;
      if (needed > limit) view.limit = Math.ceil(needed / PAGE_SIZE) * PAGE_SIZE;
      await tick();
      await holdAt(() => linkIn(link), top);
    } else window.scrollTo(0, 0);
    if (!calendar) inList = { day: view.day, spot: listSpot() };
  }
</script>

{#if detail}
  <SessionDetail guid={params[1]} {trackColor} />
{:else if changes}
  <ChangesPage />
{:else}
  <PageHeader title={t(TITLES[entry] ?? { de: "Fahrplan", en: "Schedule" })}>
    {#snippet actions()}
      {#if unseen}
        <a
          class="changes"
          href={href("schedule", "changes")}
          aria-label={t({ de: "Änderungen am Fahrplan", en: "Schedule changes" }) + `, ${t({ de: `${unseen} neue`, en: `${unseen} new` })}`}
        >
          <Icon name="clock-history" />
          <span class="badge" aria-hidden="true">{unseen > 99 ? "99+" : unseen}</span>
        </a>
      {/if}
      <div class="views" role="group" aria-label={t({ de: "Ansicht", en: "View" })}>
        <button aria-pressed={!calendar} aria-label={t({ de: "Liste", en: "List" })} onclick={showList}><Icon name="list-ul" /></button>
        <button aria-pressed={calendar} aria-label={t({ de: "Kalender", en: "Calendar" })} onclick={showCalendar}>
          <Icon name="calendar-week" />
        </button>
      </div>
    {/snippet}
  </PageHeader>

  <div>
    {#if outdated}
      <div class="status small" role="status">
        <span>
          {scheduleState.fetchedAt
            ? t({
                de: `Stand: ${dayLabel(scheduleState.fetchedAt, tz)} ${time(scheduleState.fetchedAt, tz)}. Aktualisieren klappt gerade nicht.`,
                en: `As of ${dayLabel(scheduleState.fetchedAt, tz)} ${time(scheduleState.fetchedAt, tz)}. Updating is not working right now.`,
              })
            : t({ de: "Aktualisieren klappt gerade nicht.", en: "Updating is not working right now." })}
        </span>
        <Button variant="ghost" icon="arrow-clockwise" onclick={() => loadSchedule(eventId, true)}>{t({ de: "Erneut versuchen", en: "Try again" })}</Button>
      </div>
    {/if}
    {#if favorites.syncNotice}
      <p class="status small" role="status">{t({ de: "Favoriten:", en: "Favourites:" })} {favorites.syncNotice}</p>
    {/if}

    {#if !sched}
      {#if scheduleState.loading}
        <div class="center"><Spinner label={t({ de: "Fahrplan wird geladen …", en: "Loading schedule …" })} /></div>
      {:else}
        <p>{t({ de: "Noch kein Fahrplan verfügbar.", en: "No schedule available yet." })}</p>
        <Button variant="ghost" icon="arrow-clockwise" onclick={() => loadSchedule(eventId, true)}>{t({ de: "Erneut versuchen", en: "Try again" })}</Button>
      {/if}
    {:else}
      <div class="tools">
        <div class="bar">
          <div class="search"><SearchField bind:value={view.query} placeholder={t({ de: "Titel, Person, Track …", en: "Title, person, track …" })} /></div>
          <button class="chip" class:on={active > 0} aria-haspopup="dialog" onclick={() => (filterOpen = true)}>
            <Icon name={active ? "funnel-fill" : "funnel"} /> Filter
            {#if active}<span class="badge" aria-label={t({ de: `${active} aktiv`, en: `${active} active` })}>{active}</span>{/if}
          </button>
        </div>

        <div class="days" bind:this={daysEl} role="group" aria-label={t({ de: "Tag", en: "Day" })}>
          {#if !calendar}
            <button class="chip" aria-pressed={day === ALL_DAYS} onclick={() => (view.day = ALL_DAYS)}>
              {running ? t({ de: "Ab jetzt", en: "From now" }) : t({ de: "Alle", en: "All" })}
            </button>
          {/if}
          {#each sched.days as d, i (d.index)}
            <button class="chip" aria-pressed={day === d.index} onclick={() => (view.day = d.index)}>
              {t({ de: "Tag", en: "Day" })} {i + 1}
              <span class="small">{shortDay(d.startMs, tz)}</span>
            </button>
          {/each}
        </div>

        {#if chips.length}
          <ul class="active" aria-label={t({ de: "Aktive Filter", en: "Active filters" })}>
            {#each chips as c (c.key)}
              <li>
                <button class="chip" aria-label={t({ de: `Filter entfernen: ${c.label}`, en: `Remove filter: ${c.label}` })} onclick={c.remove}>{c.label} <Icon name="x-lg" /></button>
              </li>
            {/each}
          </ul>
        {/if}
      </div>

      {#if !count}
        <div class="stack">
          <p class="muted" role="status">{t({ de: "Keine passenden Einträge.", en: "No matching entries." })}</p>
          {#if active || words.length}
            <div>
              <Button variant="ghost" onclick={() => (reset(), (view.query = ""))}>{t({ de: "Filter zurücksetzen", en: "Reset filters" })}</Button>
            </div>
          {/if}
        </div>
      {:else if calendar}
        {#if withoutRoom}
          <p class="small muted">
            {withoutRoom === 1
              ? t({ de: "1 Eintrag ohne Raum steht nur in der Liste.", en: "1 entry without a room is only in the list." })
              : t({ de: `${withoutRoom} Einträge ohne Raum stehen nur in der Liste.`, en: `${withoutRoom} entries without a room are only in the list.` })}
          </p>
        {/if}
        <CalendarView bind:this={calendarView} start={calendarStart} sessions={matching} rooms={sched.rooms} {trackColor} {tz} {now} {day} />
      {:else}
        <p class="sr-only" role="status">{count} {count === 1 ? t({ de: "Eintrag", en: "entry" }) : t({ de: "Einträge", en: "entries" })}</p>
        <div class="stack" bind:this={listEl}>
          {#each groups as g (g.ms)}
            <section aria-labelledby="t-{g.ms}">
              <h2 class="time" id="t-{g.ms}">{g.label}</h2>
              <ul class="list">
                {#each g.items as s (s.guid)}<SessionItem {s} {tz} {now} color={trackColor(s.track)} />{/each}
              </ul>
            </section>
          {/each}
          {#if count > limit}
            <Button variant="ghost" icon="chevron-down" onclick={() => (view.limit = limit + PAGE_SIZE)}>
              {t({ de: `Mehr anzeigen (noch ${count - limit})`, en: `Show more (${count - limit} left)` })}
            </Button>
          {/if}
        </div>
      {/if}

      <FilterSheet bind:filter={view.filter} bind:open={filterOpen} {count} {tracks} rooms={sched.rooms} {languages} {interpretations} {interpretationTypes} onreset={reset} />
    {/if}
  </div>
{/if}

<style>
  .status {
    display: grid;
    gap: var(--space-2);
    margin: 0 0 var(--space-3);
    color: var(--c-danger);
  }
  .center {
    display: flex;
    justify-content: center;
    padding: var(--space-5) 0;
  }
  .changes {
    position: relative;
    width: 2.75rem;
    height: 2.75rem;
    display: grid;
    place-items: center;
    color: var(--c-text);
    font-size: 1.25rem;
  }
  .changes .badge {
    position: absolute;
    top: 0;
    right: 0;
    min-width: 1.15rem;
    background: var(--c-changed);
    color: var(--c-bg);
    font-size: 0.7rem;
    line-height: 1.15rem;
  }
  .views {
    display: flex;
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    overflow: hidden;
  }
  .views button {
    width: 2.75rem;
    height: 2.75rem;
    display: grid;
    place-items: center;
    background: var(--c-surface);
    border: 0;
    color: var(--c-text);
    font-size: 1.2rem;
    cursor: pointer;
  }
  .views button:focus-visible {
    outline-offset: -3px;
  }
  .tools {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
    margin-bottom: var(--space-3);
  }
  .bar {
    display: flex;
    flex-wrap: wrap; /* bei großer Schrift passt der Knopf nicht mehr daneben */
    gap: var(--space-2);
  }
  .search {
    flex: 1 1 8rem;
    min-width: 0;
  }
  .search :global(input) {
    width: 100%;
    min-width: 0;
  }
  .days {
    display: flex;
    gap: var(--space-2);
    overflow-x: auto;
    padding-bottom: 2px;
  }
  .days .chip {
    flex: none;
    flex-direction: column;
    justify-content: center;
    gap: 0;
    line-height: 1.2;
    padding: var(--space-1) var(--space-2);
  }
  .active {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .active .chip {
    background: none;
    color: var(--c-secondary);
    border-color: var(--c-secondary);
    text-align: left;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    white-space: nowrap;
    background: var(--c-surface);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .active .chip {
    white-space: normal;
  }
  .chip.on {
    border-color: var(--c-primary);
  }
  .chip[aria-pressed="true"],
  .views button[aria-pressed="true"] {
    background: var(--c-primary);
    color: var(--c-on-primary);
    border-color: var(--c-primary);
  }
  .badge {
    min-width: 1.3rem;
    padding: 0 0.3rem;
    border-radius: 999px;
    background: var(--c-primary);
    color: var(--c-on-primary);
    font-size: 0.8rem;
    font-weight: 700;
    line-height: 1.3rem;
    text-align: center;
  }
  .time {
    position: sticky;
    top: calc(var(--nav-height) + env(safe-area-inset-top));
    z-index: 1;
    margin: 0 0 var(--space-2);
    padding: var(--space-1) 0;
    background: var(--c-bg);
    font-family: var(--font-mono);
    font-size: 1rem;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }
</style>
