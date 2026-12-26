<script lang="ts">
  import { onDestroy, untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { settings } from "$lib/core/settings.svelte";
  import { favorites, favoritesEnabled, loadFavorites, loadSchedule, scheduleState } from "$lib/schedule/sync.svelte";
  import type { Session } from "$lib/schedule/types";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import { dayLabel, time } from "./format";
  import SessionDetail from "./SessionDetail.svelte";
  import SessionItem from "./SessionItem.svelte";
  import { NO_ROOM, view } from "./view.svelte";
  import { EVENT_KIND_SHORT } from "$lib/hub/labels";
  import { isLightning } from "$lib/schedule/lightning";

  let { params }: { params: string[] } = $props();

  // Einstiege aus dem Menü (wie im Hub): #/schedule/now, /sos, /lightning, /my und
  // /all = „Events“ (im Hub /events/). Außer /now sind das wie im Hub Listen über alle Tage, ab jetzt.
  const PAGE_SIZE = 100;
  const LISTS: Record<string, { de: string; en: string }> = {
    all: { de: "Events", en: "Events" },
    my: { de: "Mein Fahrplan", en: "My Schedule" },
    sos: { de: "Self-organized Sessions", en: "Self-organized Sessions" },
    lightning: { de: "Lightning Talks", en: "Lightning talks" },
  };
  const list = $derived(Object.hasOwn(LISTS, params[0] ?? "") ? LISTS[params[0]] : null);
  const all = $derived(!!list);
  let showPast = $state(false);
  let limit = $state(PAGE_SIZE);
  $effect(() => {
    // neue Suche/Filter → wieder von vorn
    void [view.query, view.kind, view.room, view.onlyFavorites, showPast, all];
    limit = PAGE_SIZE;
  });
  let pendingNow = $state(false);
  $effect(() => {
    const p = params[0];
    if (p === "sos" || p === "lightning") {
      view.kind = p;
      view.onlyFavorites = false;
    } else if (p === "my") {
      view.onlyFavorites = true;
      view.kind = "";
    } else if (p === "now") {
      view.kind = "";
      view.onlyFavorites = false;
      pendingNow = true;
    } else if (!p || p === "all") {
      view.kind = "";
      view.onlyFavorites = false;
    }
  });
  $effect(() => {
    if (pendingNow && sched) {
      pendingNow = false;
      untrack(jumpToNow);
    }
  });

  const eventId = $derived(getEvent(settings.eventId).id);
  // Laden nur bei Wechsel der Veranstaltung: Die Ladefunktionen lesen und schreiben selbst
  // Zustand – ohne untrack würde der Effekt sich endlos selbst neu auslösen.
  $effect(() => {
    const id = eventId;
    untrack(() => {
      void loadSchedule(id);
      void loadFavorites(id);
    });
  });

  // Uhr für "läuft"/"vorbei" – jede Minute aktualisieren
  let now = $state(Date.now());
  const clock = setInterval(() => (now = Date.now()), 60_000);
  onDestroy(() => clearInterval(clock));

  const sched = $derived(scheduleState.eventId === eventId ? scheduleState.schedule : null);
  const tz = $derived(sched?.timeZone ?? "Europe/Berlin");
  /** Veranstaltung vorbei → Listen zeigen alles statt nichts */
  const over = $derived(!!sched && sched.sessions.every((s) => s.endMs <= now));

  // Standard-Tag: heute, falls Congress läuft, sonst Tag 1
  $effect(() => {
    if (!sched || view.day !== -1) return;
    const today = sched.days.find((d) => now >= d.startMs && now < d.endMs);
    view.day = today?.index ?? sched.days[0]?.index ?? 0;
  });

  // Filter: Suchwörter und Favoriten nur einmal aufbereiten, Suchtext je Eintrag merken –
  // sonst wird bei jedem Tastendruck für jeden Eintrag alles neu zusammengebaut.
  const words = $derived(view.query.trim().toLowerCase().split(/\s+/).filter(Boolean));
  const favoriteSet = $derived(view.onlyFavorites && favoritesEnabled() ? new Set(favorites.ids) : null);
  const haystacks = new WeakMap<Session, string>();
  function haystack(s: Session): string {
    let h = haystacks.get(s);
    if (h === undefined) {
      h = `${s.title} ${s.subtitle} ${s.persons.join(" ")} ${s.track} ${s.room}`.toLowerCase();
      haystacks.set(s, h);
    }
    return h;
  }

  function matches(s: Session): boolean {
    if (all ? !showPast && !over && s.endMs <= now : s.day !== view.day) return false;
    if (view.room === NO_ROOM ? !!s.room : view.room && s.room !== view.room) return false;
    if (view.kind === "lightning" ? !isLightning(s) : view.kind && s.kind !== view.kind) return false;
    if (favoriteSet && !favoriteSet.has(s.guid)) return false;
    if (!words.length) return true;
    const hay = haystack(s);
    return words.every((w) => hay.includes(w));
  }

  const matching = $derived(sched ? sched.sessions.filter(matches) : []);
  const count = $derived(matching.length);
  const groups = $derived.by(() => {
    const out: { label: string; ms: number; items: Session[] }[] = [];
    for (const s of all ? matching.slice(0, limit) : matching) {
      const last = out[out.length - 1];
      if (last && last.ms === s.startMs) last.items.push(s);
      else out.push({ label: `${all ? dayLabel(s.startMs, tz) + " " : ""}${time(s.startMs, tz)}`, ms: s.startMs, items: [s] });
    }
    return out;
  });

  const isLive = $derived(!!sched?.days.some((d) => now >= d.startMs && now < d.endMs));
  function jumpToNow() {
    const today = sched?.days.find((d) => now >= d.startMs && now < d.endMs);
    if (today) view.day = today.index;
    requestAnimationFrame(() => {
      const target = groups.find((g) => g.items.some((s) => s.endMs > now));
      const el = target && document.getElementById(`t-${target.ms}`);
      el?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      el?.focus();
    });
  }
</script>

{#if params[0] === "s" && params[1]}
  <SessionDetail guid={params[1]} />
{:else}
  <PageHeader title={t(list ?? { de: "Fahrplan", en: "Schedule" })}>
    {#snippet actions()}
      <button
        class="icon-btn"
        aria-label={t({ de: "Fahrplan aktualisieren", en: "Refresh schedule" })}
        disabled={scheduleState.loading}
        onclick={() => loadSchedule(eventId, true)}
      >
        {#if scheduleState.loading}<Spinner size={20} />{:else}<Icon name="arrow-clockwise" />{/if}
      </button>
    {/snippet}
  </PageHeader>

  <!-- Nur Fehler anzeigen; Stand/Abgleich sind Technik-Details -->
  {#if scheduleState.error || favorites.syncError}
    <p class="status small" role="alert">
      {#if scheduleState.error}
        <span class="err">{t({ de: "Aktualisieren fehlgeschlagen:", en: "Update failed:" })} {scheduleState.error}</span>
      {/if}
      {#if favorites.syncError}
        <span class="err">{t({ de: "Favoriten-Abgleich:", en: "Favourite sync:" })} {favorites.syncError}</span>
      {/if}
    </p>
  {/if}

  {#if !sched}
    {#if scheduleState.loading}
      <div class="center"><Spinner label={t({ de: "Fahrplan wird geladen …", en: "Loading schedule …" })} /></div>
    {:else}
      <p>{t({ de: "Noch kein Fahrplan verfügbar.", en: "No schedule available yet." })}</p>
      <Button variant="ghost" icon="arrow-clockwise" onclick={() => loadSchedule(eventId, true)}>
        {t({ de: "Erneut versuchen", en: "Try again" })}
      </Button>
    {/if}
  {:else}
    <div class="stack">
      {#if !all}
      <div class="days" role="group" aria-label={t({ de: "Tag", en: "Day" })}>
        {#each sched.days as d (d.index)}
          <button class="chip" aria-pressed={view.day === d.index} onclick={() => (view.day = d.index)}>
            {t({ de: "Tag", en: "Day" })} {d.index + 1}
            <span class="small">{dayLabel(d.startMs, tz)}</span>
          </button>
        {/each}
      </div>
      {/if}

      <div class="filters">
        <SearchField bind:value={view.query} placeholder={t({ de: "Titel, Person, Track …", en: "Title, person, track …" })} />
        <div class="row">
          <label class="grow">
            <span class="sr-only">{t({ de: "Raum", en: "Room" })}</span>
            <select bind:value={view.room}>
              <option value="">{t({ de: "Alle Räume", en: "All rooms" })}</option>
              {#each sched.rooms as r}<option value={r}>{r}</option>{/each}
              <option value={NO_ROOM}>{t({ de: "Ohne Raum", en: "No room" })}</option>
            </select>
          </label>
          {#if favoritesEnabled()}
            <button class="chip" aria-pressed={view.onlyFavorites} onclick={() => (view.onlyFavorites = !view.onlyFavorites)}>
              <Icon name="star-fill" /> {t({ de: "Favoriten", en: "Favourites" })}
            </button>
          {/if}
          {#if all && !over && sched.sessions.some((s) => s.endMs <= now)}
            <button class="chip" aria-pressed={showPast} onclick={() => (showPast = !showPast)}>
              <Icon name="clock-history" /> {t({ de: "Vergangene", en: "Past" })}
            </button>
          {/if}
          {#if isLive && !all}
            <button class="chip" onclick={jumpToNow}><Icon name="clock" /> {t({ de: "Jetzt", en: "Now" })}</button>
          {/if}
        </div>
      </div>

      <div class="kinds" role="group" aria-label={t({ de: "Art", en: "Kind" })}>
        <button class="chip" aria-pressed={view.kind === ""} onclick={() => (view.kind = "")}>{t({ de: "Alle", en: "All" })}</button>
        {#each Object.entries(EVENT_KIND_SHORT) as [k, label]}
          <button class="chip" aria-pressed={view.kind === k} onclick={() => (view.kind = view.kind === k ? "" : k)}>{t(label)}</button>
        {/each}
      </div>

      <p class="small muted">{count} {count === 1 ? t({ de: "Eintrag", en: "entry" }) : t({ de: "Einträge", en: "entries" })}</p>

      {#each groups as g (g.ms)}
        <section aria-labelledby="t-{g.ms}">
          <h2 class="time" id="t-{g.ms}" tabindex="-1">{g.label}</h2>
          <ul class="list">
            {#each g.items as s (s.guid)}
              <SessionItem {s} {tz} {now} />
            {/each}
          </ul>
        </section>
      {:else}
        <p class="muted">{t({ de: "Keine passenden Einträge.", en: "No matching entries." })}</p>
      {/each}
      {#if all && count > limit}
        <Button variant="ghost" icon="chevron-down" onclick={() => (limit += PAGE_SIZE)}>
          {t({ de: `Mehr anzeigen (noch ${count - limit})`, en: `Show more (${count - limit} left)` })}
        </Button>
      {/if}
    </div>
  {/if}
{/if}

<style>
  .icon-btn {
    width: 2.75rem;
    height: 2.75rem;
    display: grid;
    place-items: center;
    background: none;
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    color: var(--c-text);
    font-size: 1.2rem;
    cursor: pointer;
  }
  .status {
    margin: 0 0 var(--space-3);
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-2);
    align-items: center;
  }
  .err {
    color: var(--c-danger);
  }
  .center {
    display: flex;
    justify-content: center;
    padding: var(--space-5) 0;
  }
  .kinds {
    display: flex;
    gap: var(--space-2);
    overflow-x: auto;
    padding-bottom: var(--space-1);
  }
  .days {
    display: flex;
    gap: var(--space-2);
    overflow-x: auto;
    padding-bottom: var(--space-1);
  }
  .chip {
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    gap: var(--space-1);
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    white-space: nowrap;
    background: var(--c-surface);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .days .chip {
    flex-direction: column;
    justify-content: center;
    gap: 0;
    line-height: 1.2;
  }
  .chip[aria-pressed="true"] {
    background: var(--c-primary);
    color: var(--c-on-primary);
    border-color: var(--c-primary);
  }
  .filters {
    display: grid;
    gap: var(--space-2);
  }
  select {
    width: 100%;
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  .time {
    position: sticky;
    top: calc(var(--nav-height) + env(safe-area-inset-top));
    z-index: 1;
    margin: var(--space-3) 0 var(--space-2);
    padding: var(--space-1) 0;
    background: var(--c-bg);
    font-family: var(--font-mono);
    font-size: 1rem;
  }
  @media (min-width: 900px) {
    .time {
      top: 0;
    }
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-2);
  }
</style>
