<script lang="ts">
  import { listBadges } from "$lib/api/hub";
  import type { Assembly } from "$lib/api/types";
  import { loadHubFavorites } from "$lib/hub/favorites.svelte";
  import { loadAssembly } from "$lib/hub/lists";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { settings } from "$lib/core/settings.svelte";
  import Async from "$lib/ui/Async.svelte";
  import DetailHeader from "$lib/ui/DetailHeader.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import LinkList from "$lib/ui/LinkList.svelte";
  import BadgeTile from "../badges/BadgeTile.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import { hubLinks, webLinks } from "$lib/hub/links";

  let { id }: { id: string } = $props();
  void loadHubFavorites("assemblies");
  const load = (update: (a: Assembly) => void) => loadAssembly(id, update);
</script>

<Async {load}>
  {#snippet children(assembly)}
    <DetailHeader
      title={assembly.name}
      url={hubLinks(getEvent(settings.eventId), settings.lang).assembly(assembly.slug)}
      about={assembly.assembly_location ?? ""}
      places={[{ id: assembly.id, slug: assembly.slug, links: webLinks(assembly.links) }]}
    >
      {#snippet actions()}<HubFavoriteButton kind="assemblies" id={assembly.id} title={assembly.name} favorited={assembly.favorited} />{/snippet}
    </DetailHeader>
    <div class="stack">
      {#if assembly.banner_image?.url}
        <img class="banner" src={assembly.banner_image.url} alt="" loading="lazy" />
      {/if}
      {#if assembly.assembly_location}<p><Icon name="geo-alt" /> {assembly.assembly_location}</p>{/if}
      {#if assembly.description}<p class="desc">{pickTranslated(assembly.description)}</p>{/if}
      {#if assembly.tags?.length}<p class="muted small">#{assembly.tags.join(" #")}</p>{/if}

      <LinkList links={webLinks(assembly.links)} />

      <Async load={() => listBadges(id).catch(() => [])}>
        {#snippet children(badges)}
          {#if badges.length}
            <h2 class="headline">{t({ de: "Badges", en: "Badges" })}</h2>
            <div class="badges">
              {#each badges as b (b.id)}<BadgeTile badge={b} />{/each}
            </div>
          {/if}
        {/snippet}
      </Async>
    </div>
  {/snippet}
</Async>

<style>
  .banner {
    width: 100%;
    border-radius: var(--radius-lg);
  }
  .desc {
    white-space: pre-wrap;
  }
  .badges {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 8.75rem), 1fr));
    gap: var(--space-2);
  }
</style>
