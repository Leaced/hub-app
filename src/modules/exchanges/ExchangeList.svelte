<!-- Einträge einer Tauschbörse mit Suche und Filtern. Jeder führt zu seiner eigenen Seite (ExchangeEntryPage). -->
<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { emptyExchangeFilter, entryText, filterEntries } from "$lib/hub/exchange-filter";
  import type { ExchangeEntry, ExchangePage } from "$lib/hub/exchanges";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import FilterBar from "$lib/ui/FilterBar.svelte";
  import ExchangeFilterSheet from "./ExchangeFilterSheet.svelte";
  import { when } from "./format";
  import { view } from "./view.svelte";

  let { slug, page }: { slug: string; page: ExchangePage } = $props();
  let filterOpen = $state(false);

  const result = $derived(filterEntries(page.entries, view.filter));
  const count = $derived(result.shown.length);
  /** Gesetzte Filter als Marken zum Entfernen */
  const chosen = $derived(
    (["types", "categories"] as const).flatMap((key) =>
      view.filter[key].map((name) => ({ key: `${key}:${name}`, label: name, remove: () => (view.filter[key] = view.filter[key].filter((x) => x !== name)) })),
    ),
  );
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

</script>

{#snippet entry(e: ExchangeEntry)}
  <li class:inactive={e.inactive}>
    <!-- Ohne Nummer gibt es keine Seite des Eintrags (unbekannter Aufbau) -->
    <a class="card" href={/^\d+$/.test(e.id) ? href("exchanges", slug, e.id) : undefined}>
      <strong><bdi>{e.title}</bdi></strong>
      <span class="tags">
        {#if e.type}<span class="tag primary">{e.type}</span>{/if}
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
    <FilterBar bind:query={view.filter.query} placeholder={t({ de: "Einträge suchen", en: "Search entries" })} active={chosen} onopen={() => (filterOpen = true)} />
  {/if}
  <p class="muted small" role="status">
    {count === page.entries.length ? count : `${count} / ${page.entries.length}`}
    {page.entries.length === 1 ? t({ de: "Eintrag", en: "entry" }) : t({ de: "Einträge", en: "entries" })}
  </p>
  {#if !count}
    <p class="muted">{t({ de: "Keine Einträge gefunden.", en: "No entries found." })}</p>
    {#if chosen.length}<div><Button variant="ghost" onclick={reset}>{t({ de: "Filter zurücksetzen", en: "Reset filters" })}</Button></div>{/if}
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
  .card {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-1);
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
    -webkit-line-clamp: 9;
    line-clamp: 9;
    overflow: hidden;
  }
</style>
