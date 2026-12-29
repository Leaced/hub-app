<!-- Filter-Menü des Fahrplans mit allen Filtern (Auswahl wie im Hub, fahrplan.html.j2). -->
<script lang="ts">
  import { t, type Text } from "$lib/core/i18n";
  import type { InterpretationType } from "$lib/api/types";
  import { EVENT_KIND_SHORT, INTERPRETATION } from "$lib/hub/labels";
  import { languageName } from "$lib/hub/languages";
  import { favoritesEnabled } from "$lib/schedule/sync.svelte";
  import FilterDialog from "$lib/ui/FilterDialog.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import { NO_ROOM, type Filter } from "./filter";

  let {
    filter = $bindable(),
    open = $bindable(),
    count,
    tracks,
    rooms,
    languages,
    interpretations,
    interpretationTypes,
    onreset,
  }: {
    filter: Filter;
    open: boolean;
    count: number;
    tracks: { name: string; color?: string }[];
    rooms: string[];
    languages: string[];
    /** Sprachen und Arten der Live-Übersetzung, die es im Fahrplan gibt */
    interpretations: string[];
    interpretationTypes: InterpretationType[];
    onreset: () => void;
  } = $props();

  const RECORDED: [Filter["recorded"], Text][] = [
    ["", { de: "Alle", en: "All" }],
    ["yes", { de: "Aufgezeichnet", en: "Recorded" }],
    ["no", { de: "Nicht aufgezeichnet", en: "Not recorded" }],
  ];
  const toggled = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
</script>

<FilterDialog bind:open {count} {onreset}>
  {#if favoritesEnabled()}
    <div class="chips">
      <button class="chip" aria-pressed={filter.favorites} onclick={() => (filter.favorites = !filter.favorites)}>
        <Icon name={filter.favorites ? "star-fill" : "star"} />
        {t({ de: "Nur Favoriten", en: "Favourites only" })}
      </button>
    </div>
  {/if}

  <section aria-labelledby="f-kind">
    <h3 id="f-kind">{t({ de: "Art", en: "Kind" })}</h3>
    <div class="chips">
      {#each Object.entries(EVENT_KIND_SHORT) as [k, label] (k)}
        <button class="chip" aria-pressed={filter.kinds.includes(k)} onclick={() => (filter.kinds = toggled(filter.kinds, k))}>{t(label)}</button>
      {/each}
    </div>
  </section>

  {#if tracks.length}
    <section aria-labelledby="f-track">
      <h3 id="f-track">Tracks</h3>
      <div class="chips">
        {#each tracks as track (track.name)}
          <button class="chip" aria-pressed={filter.tracks.includes(track.name)} onclick={() => (filter.tracks = toggled(filter.tracks, track.name))}>
            {#if track.color}<span class="dot" style:background={track.color} aria-hidden="true"></span>{/if}
            {track.name}
          </button>
        {/each}
      </div>
    </section>
  {/if}

  <section aria-labelledby="f-rec">
    <h3 id="f-rec">{t({ de: "Aufzeichnung", en: "Recording" })}</h3>
    <div class="chips">
      {#each RECORDED as [value, label] (value)}
        <button class="chip" aria-pressed={filter.recorded === value} onclick={() => (filter.recorded = filter.recorded === value ? "" : value)}>{t(label)}</button>
      {/each}
    </div>
  </section>

  {#if languages.length > 1}
    <section aria-labelledby="f-lang">
      <h3 id="f-lang">{t({ de: "Sprache", en: "Language" })}</h3>
      <div class="chips">
        {#each languages as l (l)}
          <button class="chip" aria-pressed={filter.languages.includes(l)} onclick={() => (filter.languages = toggled(filter.languages, l))}>{languageName(l)}</button>
        {/each}
      </div>
    </section>
  {/if}

  {#if interpretations.length}
    <section aria-labelledby="f-int">
      <h3 id="f-int">{t({ de: "Live-Übersetzung", en: "Live translation" })}</h3>
      <div class="chips">
        {#each interpretations as l (l)}
          <button class="chip" aria-pressed={filter.interpretations.includes(l)} onclick={() => (filter.interpretations = toggled(filter.interpretations, l))}>
            {languageName(l)}
          </button>
        {/each}
      </div>
      {#if interpretationTypes.length > 1}
        <div class="chips types">
          {#each interpretationTypes as k (k)}
            <button class="chip" aria-pressed={filter.interpretationTypes.includes(k)} onclick={() => (filter.interpretationTypes = toggled(filter.interpretationTypes, k))}>
              <Icon name={INTERPRETATION[k].icon} />
              {t(INTERPRETATION[k].label)}
            </button>
          {/each}
        </div>
      {/if}
    </section>
  {/if}

  <section>
    <h3><label for="f-room">{t({ de: "Raum", en: "Room" })}</label></h3>
    <select id="f-room" bind:value={filter.room}>
      <option value="">{t({ de: "Alle Räume", en: "All rooms" })}</option>
      {#each rooms as r (r)}<option value={r}>{r}</option>{/each}
      <option value={NO_ROOM}>{t({ de: "Ohne Raum", en: "No room" })}</option>
    </select>
  </section>
</FilterDialog>

<style>
  h3 {
    margin: 0 0 var(--space-2);
    font-family: var(--font-body);
    font-size: var(--fs-base);
    font-weight: 700;
    color: var(--c-category);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .types {
    margin-top: var(--space-2);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: var(--space-1) var(--space-3);
    text-align: left;
    background: var(--c-surface);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .chip[aria-pressed="true"] {
    background: var(--c-primary);
    color: var(--c-on-primary);
    border-color: var(--c-primary);
  }
  .dot {
    flex: none;
    width: 0.8rem;
    height: 0.8rem;
    border: 1px solid var(--c-bg);
    border-radius: 50%;
  }
  select {
    width: 100%;
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
</style>
