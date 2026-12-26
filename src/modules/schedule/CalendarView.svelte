<!--
  Kalender eines Tages wie im Hub (components/calendar.html.j2): Räume nebeneinander, Zeit nach
  unten, Einträge in der Farbe ihres Tracks. Raumnamen und Uhrzeiten bleiben beim Scrollen
  stehen. Für Screenreader ist jeder Raum eine Liste, die Uhrzeit steht in jedem Eintrag –
  sichtbar nur links an der Zeitleiste.

  Es sind immer ganze Spalten zu sehen (auf dem Handy zwei); Wischen rückt um eine weiter.
  Senkrecht scrollt der äußere Bereich, waagerecht nur die Spalten darin (.cols). Zusammen in
  einem Bereich würde das Einrasten der Spalten auch senkrecht den Schwung nehmen. Die Raumnamen
  liegen deshalb außerhalb der Spalten und werden mitgeführt.
  Aufbau der Kacheln wie in EventFahrplan: Titel, Personen, unten Sprache und Track.
-->
<script lang="ts">
  import { tick, untrack } from "svelte";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import type { Session } from "$lib/schedule/types";
  import { favorites } from "$lib/schedule/sync.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import { buildCalendar, STEP_MIN } from "./calendar";
  import { cameBack } from "$lib/core/scroll";
  import { languageCodes } from "$lib/hub/languages";
  import { speakerNames } from "$lib/schedule/persons";
  import { time } from "./format";
  import { calendarScroll } from "./view.svelte";

  let {
    sessions,
    rooms,
    trackColor,
    tz,
    now,
    day,
    start,
  }: {
    sessions: Session[];
    rooms: string[];
    trackColor: (name: string) => string | undefined;
    tz: string;
    now: number;
    day: number;
    /** Nach dem Wechsel aus der Liste: Uhrzeit (ms), die oben stehen soll, oder „restore“ = wie zuletzt */
    start?: number | "restore";
  } = $props();

  const cal = $derived(buildCalendar(sessions, rooms));
  const favs = $derived(new Set(favorites.ids));
  const nowMin = $derived(cal ? (now - cal.startMs) / 60_000 : -1);
  const showNow = $derived(!!cal && nowMin >= 0 && nowMin <= cal.minutes);

  // Maße in rem, für Zeilenzahl der Titel und CSS gemeinsam
  const MINUTE = 0.22;
  const TITLE_LINE = 1.125;
  /** Rand der Kachel und die Zeile mit Sprache und Track */
  const REST = 1.75;
  /** Lange Tracknamen brechen um, wenn die Kachel hoch genug ist */
  const trackLines = (min: number) => (min >= 40 ? 2 : 1);
  /** So viele ganze Zeilen des Titels passen in eine Kachel dieser Länge */
  const titleLines = (min: number) => Math.max(1, Math.floor((min * MINUTE - REST - (trackLines(min) - 1)) / TITLE_LINE));

  let scroller: HTMLElement | undefined = $state();
  let cols: HTMLElement | undefined = $state();
  let names: HTMLElement | undefined = $state();

  /** Höhe einer Minute in px */
  const minutePx = () => (cal && cols ? cols.offsetHeight / cal.minutes : 1);

  // Beim Öffnen und beim Tageswechsel zur aktuellen Uhrzeit springen (sonst an den Anfang)
  // – aus einem Eintrag oder der Liste zurück dagegen an dieselbe Stelle
  let first = true;
  $effect(() => {
    void [day, cal?.startMs];
    const [el, c] = [scroller, cols];
    if (!el || !c) return;
    const from = first ? untrack(() => start) : undefined;
    const restore = first && calendarScroll.day === day && (from === "restore" || (from === undefined && cameBack()));
    const opened = first;
    first = false;
    tick().then(() => {
      if (!cal) return;
      if (opened && (restore || from !== undefined)) c.scrollLeft = calendarScroll.left;
      if (restore) {
        el.scrollTop = calendarScroll.top;
        // Aus einem Eintrag zurück: Was vorher bewegt war, bleibt bewegt
        if (from === undefined) return;
      } else if (typeof from === "number") {
        el.scrollTop = Math.max(0, ((from - cal.startMs) / 60_000) * minutePx() - 8);
      } else {
        el.scrollTop = showNow ? Math.max(0, nowMin * minutePx() - el.clientHeight / 4) : 0;
      }
      Object.assign(calendarScroll, { day, top: el.scrollTop, placed: el.scrollTop });
    });
  });

  /** Uhrzeit am oberen Rand und ob man seit dem Öffnen gescrollt hat (für den Wechsel zur Liste) */
  export function position(): { ms: number; moved: boolean } | null {
    if (!cal || !scroller) return null;
    const top = scroller.scrollTop;
    return { ms: cal.startMs + (top / minutePx()) * 60_000, moved: Math.abs(top - calendarScroll.placed) > 4 };
  }

  function onColumns() {
    if (!cols) return;
    if (names) names.scrollLeft = cols.scrollLeft;
    calendarScroll.left = cols.scrollLeft;
  }
  /** Eine Spalte weiter – für Maus und Tastatur, mit dem Finger wischt man */
  function step(dir: 1 | -1) {
    const col = cols?.querySelector<HTMLElement>(".room");
    if (!col) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    cols?.scrollBy({ left: dir * col.offsetWidth, behavior: calm ? "auto" : "smooth" });
  }
</script>

{#if cal}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollbarer Bereich muss per Tastatur erreichbar sein) -->
  <div
    class="scroller"
    bind:this={scroller}
    data-own-scroll
    onscroll={(e) => Object.assign(calendarScroll, { day, top: e.currentTarget.scrollTop })}
    tabindex="0"
    role="region"
    aria-label={t({ de: "Kalender", en: "Calendar" })}
    style:--min="{MINUTE}rem"
    style:--title-line="{TITLE_LINE}rem"
  >
    <div class="heads">
      <div class="corner">
        {#if cal.rooms.length > 1}
          <button aria-label={t({ de: "Vorige Räume", en: "Previous rooms" })} onclick={() => step(-1)}><Icon name="chevron-left" /></button>
          <button aria-label={t({ de: "Weitere Räume", en: "More rooms" })} onclick={() => step(1)}><Icon name="chevron-right" /></button>
        {/if}
      </div>
      <!-- Für Screenreader stehen die Namen an den Listen -->
      <div class="names" bind:this={names} aria-hidden="true">
        {#each cal.rooms as room (room.name)}<div class="name"><span>{room.name}</span></div>{/each}
      </div>
    </div>
    <div class="grid" style:--minutes={cal.minutes}>
      <div class="times track" aria-hidden="true">
        {#each cal.steps as ms, i (ms)}<span class="tick" class:hour={(i * STEP_MIN) % 60 === 0} style:--at={i * STEP_MIN}>{time(ms, tz)}</span>{/each}
      </div>
      <div class="cols" bind:this={cols} onscroll={onColumns}>
        {#each cal.rooms as room (room.name)}
          <section class="room" aria-label={room.name}>
            <h2 class="sr-only">{room.name}</h2>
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
                    <span class="body">
                      <span class="head">
                        <strong style:--lines={titleLines(i.height)}>{i.s.title}</strong>
                        {#if favs.has(i.s.guid)}<Icon name="star-fill" label={t({ de: "Favorit", en: "Favourite" })} />{/if}
                        {#if i.s.recorded === false && i.s.kind === "official"}
                          <Icon name="camera-video-off" label={t({ de: "nicht aufgezeichnet", en: "not recorded" })} />
                        {/if}
                      </span>
                      <span class="sr-only">{time(i.s.startMs, tz)}–{time(i.s.endMs, tz)}</span>
                      {#if i.s.persons.length}<span class="persons">{speakerNames(i.s).join(", ")}</span>{/if}
                    </span>
                    {#if i.s.language || i.s.track}
                      <span class="foot">
                        {#if i.s.language}<span class="lang">{languageCodes(i.s.language)}</span>{/if}
                        {#if i.s.track}<span class="topic" style:--lines={trackLines(i.height)}>{i.s.track}</span>{/if}
                      </span>
                    {/if}
                  </a>
                </li>
              {/each}
            </ul>
          </section>
        {/each}
      </div>
      {#if showNow}<div class="now" style:--at={nowMin} aria-hidden="true"></div>{/if}
    </div>
  </div>
{/if}

<style>
  .scroller {
    --head: 3rem;
    --times: 3.4rem;
    container-type: inline-size;
    /* füllt den Bildschirm unter der oberen Leiste, damit Raumnamen und Uhrzeiten stehen bleiben */
    height: calc(100dvh - var(--nav-height) - env(safe-area-inset-top) - env(safe-area-inset-bottom) - var(--space-5));
    margin: 0 calc(-1 * var(--space-3));
    overflow: hidden auto;
    border-top: 1px solid var(--c-border);
  }
  .heads,
  .grid {
    --cols: 2;
    display: flex;
  }
  .heads {
    position: sticky;
    top: 0;
    z-index: 3;
    height: var(--head);
    background: var(--c-bg);
    border-bottom: 1px solid var(--c-border);
  }
  .grid {
    position: relative;
  }
  .corner,
  .times {
    flex: none;
    width: var(--times);
    border-right: 1px solid var(--c-border);
  }
  .corner {
    display: flex;
  }
  .corner button {
    display: none;
    flex: 1;
    min-width: 0;
    padding: 0;
    place-items: center;
    background: none;
    border: 0;
    color: var(--c-text);
    cursor: pointer;
  }
  .corner button:focus-visible {
    outline-offset: -3px;
  }
  /* Mit der Maus lässt sich nicht wischen */
  @media (hover: hover) and (pointer: fine) {
    .corner button {
      display: grid;
    }
  }
  .names,
  .cols {
    flex: 1;
    min-width: 0;
    display: flex;
  }
  .names {
    overflow: hidden;
  }
  .cols {
    overflow: auto hidden;
    overscroll-behavior-x: contain;
    /* Ganze Spalten: rastet nach jedem Wischen ein */
    scroll-snap-type: x mandatory;
    scrollbar-width: none; /* läge erst am Ende des Tages */
  }
  .name {
    flex: 1 0 calc(100% / var(--cols));
    width: calc(100% / var(--cols));
    display: grid;
    place-items: center;
    padding: 0 var(--space-1);
    border-right: 1px solid var(--c-border);
    font-family: var(--font-heading);
    font-size: 1.05rem;
    font-weight: var(--fw-heading);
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
  .tick.hour {
    font-weight: 700;
    color: var(--c-text-strong);
  }
  .room {
    position: relative;
    flex: 1 0 calc(100% / var(--cols));
    width: calc(100% / var(--cols));
    border-right: 1px solid var(--c-border);
    scroll-snap-align: start;
    scroll-snap-stop: always;
  }
  /* sehr große Schrift: eine Spalte; Tablet, Querformat, Rechner: mehr */
  @container (max-width: 17rem) {
    .heads,
    .grid {
      --cols: 1;
    }
  }
  @container (min-width: 40rem) {
    .heads,
    .grid {
      --cols: 3;
    }
  }
  @container (min-width: 54rem) {
    .heads,
    .grid {
      --cols: 4;
    }
  }
  @container (min-width: 68rem) {
    .heads,
    .grid {
      --cols: 5;
    }
  }
  /* Linien alle 15 Minuten, volle Stunden kräftiger */
  .lines,
  .times {
    background:
      repeating-linear-gradient(to bottom, var(--c-border) 0 1px, transparent 1px calc(60 * var(--min))),
      repeating-linear-gradient(to bottom, color-mix(in srgb, var(--c-border) 50%, transparent) 0 1px, transparent 1px calc(15 * var(--min)));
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
    height: 100%;
    overflow: hidden;
    padding: 0.25rem 0.4rem;
    font-size: 0.75rem;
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
  /* Was nicht mehr ganz hineinpasst, rutscht in eine unsichtbare zweite Spalte statt halb abgeschnitten zu sein */
  .body {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-flow: column wrap;
    align-content: flex-start;
    overflow: hidden;
  }
  .head,
  .persons {
    width: 100%;
  }
  .head {
    display: flex;
    gap: 0.25rem;
    font-size: 0.9rem;
    line-height: var(--title-line);
  }
  strong {
    flex: 1;
    min-width: 0;
    display: -webkit-box;
    -webkit-line-clamp: var(--lines);
    line-clamp: var(--lines);
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
    hyphens: auto;
  }
  .persons {
    padding-top: 0.15rem;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .foot {
    display: flex;
    align-items: flex-end;
    gap: 0.35rem;
    padding-top: 0.15rem;
  }
  .lang {
    flex: none;
    padding: 0 0.25rem;
    border: 1px solid currentColor;
    border-radius: 0.2rem;
    font-size: 0.6875rem;
    font-weight: 700;
    line-height: 1.2;
  }
  .topic {
    min-width: 0;
    display: -webkit-box;
    -webkit-line-clamp: var(--lines);
    line-clamp: var(--lines);
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
  }
  .past {
    opacity: 0.6;
  }
  .now {
    position: absolute;
    top: calc(var(--at) * var(--min));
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
