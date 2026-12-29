<!-- Einträge einer Tauschbörse mit Suche und Filtern. Jeder führt zu seiner eigenen Seite (ExchangeEntryPage). -->
<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { emptyExchangeFilter, entryText, filterEntries } from "$lib/hub/exchange-filter";
  import type { ExchangeEntry, ExchangePage } from "$lib/hub/exchanges";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import ExchangeFilterSheet from "./ExchangeFilterSheet.svelte";
  import { when } from "./format";
  import { view } from "./view.svelte";

  let { slug, page }: { slug: string; page: ExchangePage } = $props();
  let filterOpen = $state(false);

  const result = $derived(filterEntries(page.entries, view.filter));
  const count = $derived(result.shown.length);
  const active = $derived(view.filter.types.length + view.filter.categories.length);
  const reset = () => (view.filter = { ...emptyExchangeFilter(), query: view.filter.query });

  // Manche Börsen haben über tausend Einträge: in Schritten aufbauen
  const PAGE_SIZE = 50;
  $effect(() => {
    const selection = JSON.stringify([slug, view.filter]);
    untrack(() => {
      if (view.limitFor === selection) return;
      view.limitFor = selection;
      view.limit = PAGE_SIZE;
    });
  });
  const limit = $derived(view.limit || PAGE_SIZE);
  const visible = $derived(result.shown.slice(0, limit));
  const current = $derived(visible.filter((e) => !e.inactive));
  const inactive = $derived(visible.filter((e) => e.inactive));

  const without = (key: "types" | "categories", name: string) => (view.filter[key] = view.filter[key].filter((x) => x !== name));
</script>

{#snippet entry(e: ExchangeEntry)}
  <li class:inactive={e.inactive}>
    <!-- Ohne Nummer gibt es keine Seite des Eintrags (unbekannter Aufbau) -->
    <a class="card" href={/^\d+$/.test(e.id) ? href("exchanges", slug, e.id) : undefined}>
      <strong><bdi>{e.title}</bdi></strong>
      <span class="tags">
        {#if e.type}<span class="tag type">{e.type}</span>{/if}
        {#if e.category}<span class="tag"><bdi>{e.category}</bdi></span>{/if}
      </span>
      {#if entryText(e)}<span class="text">{entryText(e)}</span>{/if}
      <span class="small muted">
        {#if e.owner.name}<Icon name="person" label={t({ de: "Von", en: "By" })} /> <bdi>{e.owner.name}</bdi>{/if}
        {#if e.created}· <time datetime={e.created}>{when(e.created)}</time>{/if}
      </span>
    </a>
  </li>
{/snippet}

<div class="stack">
  {#if page.entries.length}
    <div class="bar">
      <div class="search"><SearchField bind:value={view.filter.query} placeholder={t({ de: "Einträge suchen", en: "Search entries" })} /></div>
      <button class="chip" class:on={active > 0} aria-haspopup="dialog" onclick={() => (filterOpen = true)}>
        <Icon name={active ? "funnel-fill" : "funnel"} /> Filter
        {#if active}<span class="badge" aria-label={t({ de: `${active} aktiv`, en: `${active} active` })}>{active}</span>{/if}
      </button>
    </div>
    {#if active}
      <ul class="active" aria-label={t({ de: "Aktive Filter", en: "Active filters" })}>
        {#each ["types", "categories"] as const as key (key)}
          {#each view.filter[key] as name (name)}
            <li>
              <button class="chip" aria-label={t({ de: `Filter entfernen: ${name}`, en: `Remove filter: ${name}` })} onclick={() => without(key, name)}><bdi>{name}</bdi> <Icon name="x-lg" /></button>
            </li>
          {/each}
        {/each}
      </ul>
    {/if}
  {/if}
  <p class="muted small" role="status">
    {count === page.entries.length ? count : `${count} / ${page.entries.length}`}
    {page.entries.length === 1 ? t({ de: "Eintrag", en: "entry" }) : t({ de: "Einträge", en: "entries" })}
  </p>
  {#if !count}
    <p class="muted">{t({ de: "Keine Einträge gefunden.", en: "No entries found." })}</p>
    {#if active}<div><Button variant="ghost" onclick={reset}>{t({ de: "Filter zurücksetzen", en: "Reset filters" })}</Button></div>{/if}
  {/if}
  {#if current.length}<ul class="list">{#each current as e (e.id)}{@render entry(e)}{/each}</ul>{/if}
  {#if inactive.length}
    <h2 class="headline">{t({ de: "Inaktive Einträge", en: "Inactive entries" })}</h2>
    <ul class="list">{#each inactive as e (e.id)}{@render entry(e)}{/each}</ul>
  {/if}
  {#if count > limit}
    <Button variant="ghost" icon="chevron-down" onclick={() => (view.limit = limit + PAGE_SIZE)}>
      {t({ de: `Mehr anzeigen (noch ${count - limit})`, en: `Show more (${count - limit} left)` })}
    </Button>
  {:else if page.more}
    <p class="muted small">{t({ de: "Es gibt noch mehr Einträge – die ältesten stehen nur im Hub.", en: "There are more entries – the oldest are only in the Hub." })}</p>
  {/if}
</div>

<ExchangeFilterSheet bind:filter={view.filter} bind:open={filterOpen} {count} types={result.types} categories={result.categories} onreset={reset} />

<style>
  p {
    margin: 0;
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
  .active {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .active li {
    min-width: 0;
    max-width: 100%;
  }
  .active .chip {
    max-width: 100%;
    background: none;
    color: var(--c-secondary);
    border-color: var(--c-secondary);
    text-align: start;
  }
  .chip.on {
    border-color: var(--c-primary);
  }
  .badge {
    min-width: 1.3rem;
    padding: 0 0.3rem;
    border-radius: 999px;
    background: var(--c-primary);
    color: var(--c-on-primary);
    font-size: var(--fs-small);
    font-weight: 700;
    text-align: center;
  }
  .card {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-1);
    padding: var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    color: var(--c-text);
    text-decoration: none;
  }
  .card:hover strong {
    text-decoration: underline;
  }
  strong {
    color: var(--c-text-strong);
  }
  .inactive {
    opacity: 0.7;
  }
  .text {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-2);
  }
  .tag {
    max-width: 100%;
    padding: 0.1rem var(--space-2);
    background: var(--c-tag);
    border: 1px solid var(--c-tag-border);
    border-radius: var(--radius);
    font-size: var(--fs-small);
  }
  .type {
    background: var(--c-primary);
    border-color: var(--c-primary);
    color: var(--c-on-primary);
  }
</style>
