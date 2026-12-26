<!--
  Kalender eines Tages wie im Hub (components/calendar.html.j2): Räume nebeneinander, Zeit nach
  unten, Einträge in der Farbe ihres Tracks. Raumnamen und Uhrzeiten bleiben beim Scrollen
  stehen. Für Screenreader ist jeder Raum eine Liste, die Uhrzeit steht in jedem Eintrag.
-->
<script lang="ts">
  import { tick } from "svelte";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import type { Session } from "$lib/schedule/types";
  import { favorites } from "$lib/schedule/sync.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import { buildCalendar } from "./calendar";
  import { cameBack } from "$lib/core/scroll";
  import { time } from "./format";
  import { calendarScroll } from "./view.svelte";

  let {
    sessions,
    rooms,
    trackColor,
    tz,
    now,
    day,
  }: { sessions: Session[]; rooms: string[]; trackColor: (name: string) => string | undefined; tz: string; now: number; day: number } = $props();

  const cal = $derived(buildCalendar(sessions, rooms));
  const favs = $derived(new Set(favorites.ids));
  const nowMin = $derived(cal ? (now - cal.startMs) / 60_000 : -1);
  const showNow = $derived(!!cal && nowMin >= 0 && nowMin <= cal.minutes);

  // Beim Öffnen und beim Tageswechsel zur aktuellen Uhrzeit springen (sonst an den Anfang)
  // – aus einem Eintrag zurück dagegen an dieselbe Stelle
  let first = true;
  let scroller: HTMLElement | undefined = $state();
  $effect(() => {
    void [day, cal?.startMs];
    const el = scroller;
    if (!el) return;
    const returning = first && cameBack() && calendarScroll.day === day;
    first = false;
    tick().then(() => {
      if (returning) {
        el.scrollTo(calendarScroll.left, calendarScroll.top);
        return;
      }
      const line = el.querySelector<HTMLElement>(".now");
      el.scrollTop = line ? Math.max(0, line.offsetTop - el.clientHeight / 4) : 0;
    });
  });
</script>

{#if cal}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollbarer Bereich muss per Tastatur erreichbar sein) -->
  <div class="scroller" bind:this={scroller} data-own-scroll onscroll={(e) => Object.assign(calendarScroll, { day, top: e.currentTarget.scrollTop, left: e.currentTarget.scrollLeft })} tabindex="0" role="region" aria-label={t({ de: "Kalender", en: "Calendar" })}>
    <div class="grid" style:--minutes={cal.minutes}>
      <div class="times" aria-hidden="true">
        <div class="corner"></div>
        <div class="track">
          {#each cal.steps as ms, i (ms)}<span class="tick" style:--at={i * 30}>{time(ms, tz)}</span>{/each}
        </div>
      </div>
      {#each cal.rooms as room (room.name)}
        <section class="room" aria-label={room.name}>
          <h2 class="name"><span>{room.name}</span></h2>
          <ul class="track lines">
            {#each room.items as i (i.s.guid)}
              <li
                style:--at={i.top}
                style:--len={i.height}
                style:--lane={i.lane}
                style:--lanes={i.lanes}
                style:--track={trackColor(i.s.track) ?? "var(--c-secondary)"}
              >
                <a href={href("schedule", "s", i.s.guid)} class:past={i.s.endMs <= now}>
                  <strong>{i.s.title}</strong>
                  <span class="small">
                    {time(i.s.startMs, tz)}–{time(i.s.endMs, tz)}
                    {#if favs.has(i.s.guid)}<Icon name="star-fill" label={t({ de: "Favorit", en: "Favourite" })} />{/if}
                  </span>
                  {#if i.s.persons.length}<span class="small">{i.s.persons.join(", ")}</span>{/if}
                </a>
              </li>
            {/each}
          </ul>
        </section>
      {/each}
      {#if showNow}<div class="now" style:--at={nowMin} aria-hidden="true"></div>{/if}
    </div>
  </div>
{/if}

<style>
  .scroller {
    --min: 0.14rem; /* Höhe einer Minute */
    --head: 3rem;
    /* füllt den Bildschirm unter der oberen Leiste, damit Raumnamen und Uhrzeiten stehen bleiben */
    height: calc(100dvh - var(--nav-height) - env(safe-area-inset-top) - var(--space-4));
    margin: 0 calc(-1 * var(--space-3));
    overflow: auto;
    overscroll-behavior-x: contain; /* senkrecht läuft das Scrollen am Rand in die Seite weiter */
    border-top: 1px solid var(--c-border);
  }
  .grid {
    position: relative;
    display: flex;
    width: max-content;
    min-width: 100%;
  }
  .times {
    position: sticky;
    left: 0;
    z-index: 3;
    flex: none;
    width: 3.4rem;
    background: var(--c-bg);
    border-right: 1px solid var(--c-border);
  }
  .corner,
  .name {
    position: sticky;
    top: 0;
    z-index: 2;
    height: var(--head);
    background: var(--c-bg);
    border-bottom: 1px solid var(--c-border);
  }
  .name {
    display: grid;
    place-items: center;
    margin: 0;
    padding: 0 var(--space-1);
    font-size: 1.05rem;
    line-height: 1.15;
    text-align: center;
    color: var(--c-text-strong);
  }
  .name span {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
  }
  .track {
    position: relative;
    height: calc(var(--minutes) * var(--min));
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .tick {
    position: absolute;
    top: calc(var(--at) * var(--min));
    right: var(--space-1);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--c-text-muted);
  }
  .room {
    flex: 1 0 9.5rem;
    width: 9.5rem;
    border-right: 1px solid var(--c-border);
  }
  /* Linien alle 30 Minuten */
  .lines {
    background: repeating-linear-gradient(to bottom, var(--c-border) 0 1px, transparent 1px calc(30 * var(--min)));
  }
  li {
    position: absolute;
    top: calc(var(--at) * var(--min));
    height: calc(var(--len) * var(--min));
    left: calc(100% / var(--lanes) * var(--lane));
    width: calc(100% / var(--lanes));
    padding: 1px 2px;
  }
  a {
    display: flex;
    flex-direction: column;
    gap: 1px;
    height: 100%;
    overflow: hidden;
    padding: 0.2rem 0.35rem;
    font-size: 0.8125rem;
    line-height: 1.25;
    color: var(--c-text-strong);
    text-decoration: none;
    /* Trackfarbe wie im Hub, abgetönt für lesbaren Text in jedem Design */
    background: color-mix(in srgb, var(--track) 26%, var(--c-surface));
    border-left: 4px solid var(--track);
    border-radius: var(--radius);
  }
  a:focus-visible {
    outline-offset: -2px;
  }
  strong {
    overflow-wrap: anywhere;
    hyphens: auto;
  }
  .small {
    font-size: 0.75rem;
  }
  .past {
    opacity: 0.6;
  }
  .now {
    position: absolute;
    top: calc(var(--head) + var(--at) * var(--min));
    left: 0;
    right: 0;
    z-index: 1;
    border-top: 2px solid var(--c-danger);
    pointer-events: none;
  }
  @media (min-width: 900px) {
    .scroller {
      margin: 0;
    }
  }
</style>
