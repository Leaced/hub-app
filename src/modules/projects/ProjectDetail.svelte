<script lang="ts">
  import type { Project } from "$lib/api/types";
  import { loadHubFavorites } from "$lib/hub/favorites.svelte";
  import { loadProject } from "$lib/hub/lists";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { settings } from "$lib/core/settings.svelte";
  import { hubLinks, webLinks } from "$lib/hub/links";
  import AssemblyLink from "$lib/ui/AssemblyLink.svelte";
  import Async from "$lib/ui/Async.svelte";
  import Contacts from "$lib/ui/Contacts.svelte";
  import DetailHeader from "$lib/ui/DetailHeader.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import LinkList from "$lib/ui/LinkList.svelte";
  import TagList from "$lib/ui/TagList.svelte";

  let { id }: { id: string } = $props();
  void loadHubFavorites("projects");
  const load = (update: (p: Project) => void) => loadProject(id, update);
</script>

<Async {load}>
  {#snippet children(p)}
    {@const url = hubLinks(getEvent(settings.eventId), settings.lang).project(p.slug)}
    <DetailHeader
      title={p.name}
      {url}
      about={p.location ?? ""}
      places={[{ id: p.id, slug: p.slug, links: webLinks(p.links) }, ...(p.assembly_id ? [{ id: p.assembly_id }] : [])]}
    >
      {#snippet actions()}<HubFavoriteButton kind="projects" id={p.id} title={p.name} favorited={p.favorited} />{/snippet}
    </DetailHeader>
    <div class="stack">
      {#if p.banner_image?.url}<img class="banner" src={p.banner_image.url} alt="" loading="lazy" />{/if}
      {#if p.location}<p><Icon name="geo-alt" /> {p.location}</p>{/if}
      {#if p.assembly_id}<p><Icon name="person-arms-up" label="Assembly" /> <AssemblyLink id={p.assembly_id} /></p>
      {:else}<Contacts {url} label={t({ de: "Organisiert von", en: "Organized by" })} />{/if}
      {#if p.description}<p class="text">{pickTranslated(p.description)}</p>{/if}
      <LinkList links={webLinks(p.links)} />
      <TagList tags={p.tags} />
    </div>
  {/snippet}
</Async>

<style>
  .banner {
    width: 100%;
  }
  p {
    margin: 0;
  }
  .text {
    white-space: pre-wrap;
  }
</style>
