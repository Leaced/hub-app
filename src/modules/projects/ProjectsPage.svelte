<!-- Projekte (/projects/): Liste mit Suche und Favoriten, Detail – wie die Projektseiten im Hub. -->
<script lang="ts">
  import { listProjects } from "$lib/api/hub";
  import type { Project } from "$lib/api/types";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { currentToken } from "$lib/core/settings.svelte";
  import { isFavorite } from "$lib/hub/favorites.svelte";
  import Async from "$lib/ui/Async.svelte";
  import Card from "$lib/ui/Card.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import ProjectDetail from "./ProjectDetail.svelte";

  let { params }: { params: string[] } = $props();
  let query = $state("");
  let onlyFav = $state(false);

  function matches(p: Project): boolean {
    if (onlyFav && !isFavorite("projects", p.id, p.favorited)) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay = [p.name, p.location ?? "", ...(p.tags ?? []), pickTranslated(p.description)].join(" ").toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  }
</script>

{#if params[0]}
  <ProjectDetail id={params[0]} />
{:else}
  <PageHeader title={t({ de: "Projekte", en: "Projects" })} />
  <div class="stack">
    <SearchField bind:value={query} placeholder={t({ de: "Suchen (Name, Ort, Tag)", en: "Search (name, location, tag)" })} />
    {#if currentToken()}
      <div>
        <button class="chip" aria-pressed={onlyFav} onclick={() => (onlyFav = !onlyFav)}>
          <Icon name="star-fill" /> {t({ de: "Favoriten", en: "Favourites" })}
        </button>
      </div>
    {/if}
    <Async load={listProjects} keep="projects">
      {#snippet children(list)}
        {@const shown = list.filter(matches)}
        <p class="muted small">{shown.length} / {list.length}</p>
        <ul class="list">
          {#each shown as p (p.id)}
            <li class="item">
              <Card href={href("projects", p.id)}>
                <strong>{p.name}</strong>
                {#if p.location}<div class="muted small"><Icon name="geo-alt" /> {p.location}</div>{/if}
              </Card>
              <HubFavoriteButton kind="projects" id={p.id} title={p.name} favorited={p.favorited} />
            </li>
          {/each}
        </ul>
      {/snippet}
    </Async>
  </div>
{/if}

<style>
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-2);
  }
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
</style>
