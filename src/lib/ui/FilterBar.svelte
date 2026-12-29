<!--
  Suchfeld, Filter-Knopf mit Anzahl und darunter die aktiven Filter zum Entfernen (Fahrplan, Tauschbörsen).
  children: weitere Zeile dazwischen, z. B. die Tage. Das Menü dazu: FilterDialog.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "$lib/core/i18n";
  import Icon from "./Icon.svelte";
  import SearchField from "./SearchField.svelte";

  let {
    query = $bindable(),
    placeholder,
    active,
    onopen,
    children,
  }: { query: string; placeholder: string; active: { key: string; label: string; remove: () => void }[]; onopen: () => void; children?: Snippet } = $props();
</script>

<div class="tools">
  <div class="bar">
    <div class="search"><SearchField bind:value={query} {placeholder} /></div>
    <button class="chip" class:on={active.length > 0} aria-haspopup="dialog" onclick={onopen}>
      <Icon name={active.length ? "funnel-fill" : "funnel"} /> Filter
      {#if active.length}<span class="counter" aria-label={t({ de: `${active.length} aktiv`, en: `${active.length} active` })}>{active.length}</span>{/if}
    </button>
  </div>
  {@render children?.()}
  {#if active.length}
    <ul class="chips" aria-label={t({ de: "Aktive Filter", en: "Active filters" })}>
      {#each active as f (f.key)}
        <li>
          <button class="chip" aria-label={t({ de: `Filter entfernen: ${f.label}`, en: `Remove filter: ${f.label}` })} onclick={f.remove}><bdi>{f.label}</bdi> <Icon name="x-lg" /></button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .tools {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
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
  .on {
    border-color: var(--c-primary);
  }
  li {
    min-width: 0;
    max-width: 100%;
  }
  li .chip {
    background: none;
    border-color: var(--c-secondary);
    color: var(--c-secondary);
  }
</style>
