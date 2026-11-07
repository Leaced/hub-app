<script lang="ts">
  import { onDestroy, untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { settings } from "$lib/core/settings.svelte";
  import { favorites, favoritesEnabled, loadFavorites, loadSchedule, scheduleState } from "$lib/schedule/sync.svelte";
  import { href } from "$lib/core/router.svelte";
  import type { Session } from "$lib/schedule/types";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import { dateTime, dayLabel, time } from "./format";
  import SessionDetail from "./SessionDetail.svelte";
  import SessionItem from "./SessionItem.svelte";
  import { NO_ROOM, view } from "./view.svelte";
  import { EVENT_KIND_SHORT } from "$lib/hub/labels";

  let { params }: { params: string[] } = $props();

  // Einstiege aus dem Menü (wie im Hub): #/schedule/now, /sos, /my
  let pendingNow = $state(false);
  $effect(() => {
    const p = params[0];
    if (p === "sos") {
      view.kind = "sos";
      view.onlyFavorites = false;
    } else if (p === "my") {
      view.onlyFavorites = true;
      view.kind = "";
    } else if (p === "now") {
      view.kind = "";
      view.onlyFavorites = false;
      pendingNow = true;
    } else if (!p) {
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

  // Standard-Tag: heute, falls Congress läuft, sonst Tag 1
  $effect(() => {
    if (!sched || view.day !== -1) return;
    const today = sched.days.find((d) => now >= d.startMs && now < d.endMs);
    view.day = today?.index ?? sched.days[0]?.index ?? 0;
  });

  function matches(s: Session): boolean {
    if (s.day !== view.day) return false;
    if (view.room === NO_ROOM ? !!s.room : view.room && s.room !== view.room) return false;
    if (view.kind && s.kind !== view.kind) return false;
    if (view.onlyFavorites && favoritesEnabled() && !favorites.ids.includes(s.guid)) return false;
    const q = view.query.trim().toLowerCase();
    if (!q) return true;
    const hay = `${s.title} ${s.subtitle} ${s.persons.join(" ")} ${s.track} ${s.room}`.toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  }

  const groups = $derived.by(() => {
    if (!sched) return [];
    const out: { label: string; ms: number; items: Session[] }[] = [];
    for (const s of sched.sessions) {
      if (!matches(s)) continue;
      const last = out[out.length - 1];
      if (last && last.ms === s.startMs) last.items.push(s);
      else out.push({ label: time(s.startMs, tz), ms: s.startMs, items: [s] });
    }
    return out;
  });
  const count = $derived(groups.reduce((n, g) => n + g.items.length, 0));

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
  <PageHeader title={t({ de: "Fahrplan", en: "Schedule" })}>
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

  <p class="status small muted" aria-live="polite">
    {#if scheduleState.fetchedAt}
      <Icon name="cloud-check" />
      {t({ de: "Offline verfügbar · Stand", en: "Available offline · as of" })}
      {dateTime(scheduleState.fetchedAt)}
    {/if}
    {#if !favoritesEnabled()}
      <span>· <a href={href("settings")}>{t({ de: "Favoriten mit Hub-Token", en: "Favourites need a Hub token" })}</a></span>
    {:else}
      <span>
        {#if favorites.syncing}
          · {t({ de: "Favoriten werden abgeglichen …", en: "Syncing favourites …" })}
        {:else if favorites.syncError}
          · <span class="err">{t({ de: "Favoriten-Abgleich:", en: "Favourite sync:" })} {favorites.syncError}</span>
        {:else if favorites.syncedAt}
          · <Icon name="arrow-left-right" /> {t({ de: "Favoriten mit Hub abgeglichen", en: "Favourites synced with Hub" })}
        {/if}
      </span>
    {/if}
    {#if scheduleState.error}
      <span class="err">{t({ de: "Aktualisieren fehlgeschlagen:", en: "Update failed:" })} {scheduleState.error}</span>
    {/if}
  </p>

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
      <div class="days" role="group" aria-label={t({ de: "Tag", en: "Day" })}>
        {#each sched.days as d (d.index)}
          <button class="chip" aria-pressed={view.day === d.index} onclick={() => (view.day = d.index)}>
            {t({ de: "Tag", en: "Day" })} {d.index + 1}
            <span class="small">{dayLabel(d.startMs, tz)}</span>
          </button>
        {/each}
      </div>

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
          {#if isLive}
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

      <p class="small muted">{count} {t({ de: "Einträge", en: "entries" })}</p>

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
    </div>
  {/if}
{/if}

<style>
  .icon-btn {
    width: 44px;
    height: 44px;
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
    min-height: 44px;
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
    min-height: 44px;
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
