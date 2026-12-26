<script lang="ts">
  import { listAssemblies } from "$lib/api/hub";
  import type { Assembly } from "$lib/api/types";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import Async from "$lib/ui/Async.svelte";
  import Card from "$lib/ui/Card.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import AssemblyDetail from "./AssemblyDetail.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import { isFavorite } from "$lib/hub/favorites.svelte";
  import { currentToken } from "$lib/core/settings.svelte";

  let { params }: { params: string[] } = $props();
  let query = $state("");
  let onlyFav = $state(false);

  function matches(a: Assembly, q: string): boolean {
    if (!q) return true;
    const hay = [a.name, a.slug, a.assembly_location ?? "", ...(a.tags ?? [])].join(" ").toLowerCase();
    return q
      .toLowerCase()
      .split(/\s+/)
      .every((w) => hay.includes(w));
  }
</script>

{#if params[0]}
  <AssemblyDetail id={params[0]} />
{:else}
  <PageHeader title={t({ de: "Assemblies", en: "Assemblies" })} />
  <div class="stack">
    <SearchField bind:value={query} placeholder={t({ de: "Suchen (Name, Ort, Tag)", en: "Search (name, location, tag)" })} />
    <Async load={listAssemblies} keep="assemblies">
      {#snippet children(list)}
        {@const shown = list.filter((a) => matches(a, query) && (!onlyFav || isFavorite("assemblies", a.id, a.favorited)))}
        {#if currentToken()}
          <div>
            <button class="chip" aria-pressed={onlyFav} onclick={() => (onlyFav = !onlyFav)}>
              <Icon name="star-fill" /> {t({ de: "Favoriten", en: "Favourites" })}
            </button>
          </div>
        {/if}
        <p class="muted small">{shown.length} / {list.length}</p>
        <ul class="list">
          {#each shown as a (a.id)}
            <li>
              <div class="item">
              <Card href={href("assemblies", a.id)}>
                <div class="row">
                  <strong class="grow">{a.name}</strong>
                  {#if a.is_official}<Icon name="patch-check-fill" label="offiziell" />{/if}
                </div>
                {#if a.assembly_location}<div class="muted small"><Icon name="geo-alt" /> {a.assembly_location}</div>{/if}
              </Card>
                <HubFavoriteButton kind="assemblies" id={a.id} title={a.name} favorited={a.favorited} />
              </div>
            </li>
          {/each}
        </ul>
      {/snippet}
    </Async>
  </div>
{/if}

<style>
  .item {
    display: flex;
    align-items: stretch;
    gap: var(--space-1);
  }
  .item :global(.card) {
    flex: 1;
    min-width: 0;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-height: 2.75rem;
    padding: 0 var(--space-3);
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
  .list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: var(--space-2);
  }
</style>
