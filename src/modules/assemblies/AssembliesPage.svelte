<script lang="ts">
  import { untrack } from "svelte";
  import { loadList } from "$lib/hub/lists";
  import type { Assembly } from "$lib/api/types";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import Async from "$lib/ui/Async.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import ListEntry from "$lib/ui/ListEntry.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import AssemblyDetail from "./AssemblyDetail.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import { isFavorite, loadHubFavorites } from "$lib/hub/favorites.svelte";
  import { currentToken } from "$lib/core/settings.svelte";

  let { params }: { params: string[] } = $props();
  let query = $state("");
  let onlyFav = $state(false);

  const load = (update: (list: Assembly[]) => void) => loadList("assemblies", update);
  $effect(() => {
    if (!params[0]) untrack(() => void loadHubFavorites("assemblies"));
  });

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
    <Async {load} keep="assemblies">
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
            <ListEntry
              href={href("assemblies", a.id)}
              title={a.name}
              badge={a.is_official ? { icon: "patch-check-fill", label: t({ de: "offiziell", en: "official" }) } : undefined}
              lines={a.assembly_location ? [{ icon: "geo-alt", label: t({ de: "Ort", en: "Location" }), text: a.assembly_location }] : []}
              tags={a.tags}
            >
              {#snippet actions()}<HubFavoriteButton kind="assemblies" id={a.id} title={a.name} favorited={a.favorited} />{/snippet}
            </ListEntry>
          {/each}
        </ul>
      {/snippet}
    </Async>
  </div>
{/if}
