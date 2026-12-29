<!-- Filter einer Tauschbörse: Art und Kategorie mit Anzahl wie im Hub (exchanges/list.html.j2), hier mit Mehrfachauswahl. -->
<script lang="ts">
  import { t } from "$lib/core/i18n";
  import { POPULAR, popularCategories, toggled, type ExchangeFilter, type Facet } from "$lib/hub/exchange-filter";
  import FilterDialog from "$lib/ui/FilterDialog.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";

  let {
    filter = $bindable(),
    open = $bindable(),
    count,
    types,
    categories,
    onreset,
  }: { filter: ExchangeFilter; open: boolean; count: number; types: Facet[]; categories: Facet[]; onreset: () => void } = $props();

  let search = $state("");
  let all = $state(false);
  // Beim nächsten Öffnen wieder kurz
  $effect(() => {
    if (open) return;
    search = "";
    all = false;
  });

  /** Beim Öffnen gewählte Reihenfolge behalten: Sonst springt eine angetippte Kategorie an den Anfang */
  let pinned = $state.raw<string[]>([]);
  $effect.pre(() => {
    if (!open) pinned = filter.categories;
  });

  const wanted = $derived(search.trim().toLowerCase());
  const offered = $derived.by(() => {
    if (wanted) return categories.filter((c) => c.name.toLowerCase().includes(wanted));
    if (all) return categories.filter((c) => c.count || filter.categories.includes(c.name));
    const short = popularCategories(categories, pinned);
    return [...short, ...categories.filter((c) => filter.categories.includes(c.name) && !short.includes(c))];
  });
</script>

{#snippet chips(list: Facet[], key: "types" | "categories")}
  <div class="chips">
    {#each list as f (f.name)}
      <button class="chip" aria-pressed={filter[key].includes(f.name)} onclick={() => (filter[key] = toggled(filter[key], f.name))}>
        <bdi>{f.name}</bdi>
        <span class="count" aria-hidden="true">{f.count}</span>
        <span class="sr-only">{f.count} {f.count === 1 ? t({ de: "Eintrag", en: "entry" }) : t({ de: "Einträge", en: "entries" })}</span>
      </button>
    {/each}
  </div>
{/snippet}

<FilterDialog bind:open {count} {onreset}>
  {#if types.length}
    <section aria-labelledby="x-type">
      <h3 id="x-type">{t({ de: "Art", en: "Kind" })}</h3>
      {@render chips(types, "types")}
    </section>
  {/if}
  {#if categories.length}
    <section aria-labelledby="x-cat">
      <h3 id="x-cat">{t({ de: "Kategorie", en: "Category" })}</h3>
      {#if categories.length > POPULAR}
        <div class="search"><SearchField bind:value={search} placeholder={t({ de: "Kategorie suchen", en: "Search category" })} /></div>
      {/if}
      {@render chips(offered, "categories")}
      {#if wanted && !offered.length}
        <p class="muted" role="status">{t({ de: "Keine passende Kategorie.", en: "No matching category." })}</p>
      {:else if !wanted && !all && categories.length > offered.length}
        <button class="more" onclick={() => (all = true)}>{t({ de: `Alle ${categories.length} Kategorien`, en: `All ${categories.length} categories` })}</button>
      {/if}
    </section>
  {/if}
</FilterDialog>

<style>
  h3 {
    margin: 0 0 var(--space-2);
    font-family: var(--font-body);
    font-size: var(--fs-base);
    font-weight: 700;
    color: var(--c-category);
  }
  p {
    margin: 0;
  }
  .search {
    margin-bottom: var(--space-2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .chip {
    max-width: 100%;
    gap: var(--space-2);
    padding-block: var(--space-1);
    text-align: start;
  }
  bdi {
    min-width: 0;
  }
  .count {
    flex: none;
    padding: 0 0.4rem;
    border-radius: var(--radius);
    background: var(--c-success);
    color: var(--c-on-success);
    font-size: var(--fs-small);
    font-weight: 700;
  }
  .more {
    min-height: 2.75rem;
    padding: 0;
    background: none;
    border: 0;
    color: var(--c-link);
    cursor: pointer;
  }
</style>
