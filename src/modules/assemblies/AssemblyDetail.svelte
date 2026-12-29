<!--
  Assembly, aufgebaut wie im Hub (assembly.html.j2): Ort, Kontakte, Tags, Text, Links, dann Habitat,
  Projekte, Räume, Veranstaltungen und Badges. Habitat und Projekte kommen aus den gespeicherten Listen,
  Räume und Veranstaltungen aus dem Fahrplan auf dem Gerät – dafür sind keine weiteren Abfragen nötig.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { listBadges } from "$lib/api/hub";
  import type { Assembly, Project, Room } from "$lib/api/types";
  import { loadHubFavorites } from "$lib/hub/favorites.svelte";
  import { ROOM_TYPE } from "$lib/hub/labels";
  import { loadAssembly, loadList } from "$lib/hub/lists";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { scheduleState } from "$lib/schedule/sync.svelte";
  import Async from "$lib/ui/Async.svelte";
  import Contacts from "$lib/ui/Contacts.svelte";
  import DetailHeader from "$lib/ui/DetailHeader.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import LinkList from "$lib/ui/LinkList.svelte";
  import ListEntry from "$lib/ui/ListEntry.svelte";
  import TagList from "$lib/ui/TagList.svelte";
  import BadgeTile from "../badges/BadgeTile.svelte";
  import SessionSections from "../schedule/SessionSections.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import type { C3navPlace } from "$lib/hub/c3nav";
  import { hubLinks, webLinks } from "$lib/hub/links";

  let { id }: { id: string } = $props();
  const event = $derived(getEvent(settings.eventId));
  const load = (update: (a: Assembly) => void) => loadAssembly(id, update);
  let place = $state<C3navPlace | null>(null);

  let assemblies = $state.raw<Assembly[]>([]);
  let projects = $state.raw<Project[]>([]);
  $effect(() => {
    void event.id;
    untrack(() => {
      void loadHubFavorites("assemblies");
      void loadHubFavorites("projects");
      const showAssemblies = (l: Assembly[]) => (assemblies = l);
      const showProjects = (l: Project[]) => (projects = l);
      loadList("assemblies", showAssemblies).then(showAssemblies, () => {});
      loadList("projects", showProjects).then(showProjects, () => {});
    });
  });

  const members = $derived(assemblies.filter((a) => a.parent_id === id));
  const ownProjects = $derived(projects.filter((p) => p.assembly_id === id));
  const rooms = $derived(hubMeta.eventId === event.id ? hubMeta.rooms.filter((r) => r.assembly_id === id) : []);
  // Self-organized Sessions gehören formal zu einer Sammel-Assembly, der Hub zeigt sie dort nicht
  const sessions = $derived((scheduleState.schedule?.sessions ?? []).filter((s) => s.assemblyId === id && s.kind !== "sos"));

  const at = (text: string | null | undefined) => (text ? [{ icon: "geo-alt", label: t({ de: "Ort", en: "Location" }), text }] : []);
  const roomLines = (r: Room) => [
    { icon: "door-open", label: t({ de: "Typ", en: "Type" }), text: t(ROOM_TYPE[r.room_type] ?? ROOM_TYPE.other) },
    ...(r.capacity ? [{ icon: "people", label: t({ de: "Plätze", en: "Capacity" }), text: String(r.capacity) }] : []),
  ];
</script>

{#snippet assemblyList(list: Assembly[])}
  <ul class="list">
    {#each list as a (a.id)}
      <ListEntry href={href("assemblies", a.id)} title={a.name} lines={at(a.assembly_location)}>
        {#snippet actions()}<HubFavoriteButton kind="assemblies" id={a.id} title={a.name} favorited={a.favorited} />{/snippet}
      </ListEntry>
    {/each}
  </ul>
{/snippet}

<Async {load}>
  {#snippet children(assembly)}
    {@const url = hubLinks(event, settings.lang).assembly(assembly.slug)}
    {@const parent = assemblies.find((a) => a.id === assembly.parent_id)}
    <DetailHeader title={assembly.name} {url} about={assembly.assembly_location ?? ""} places={[{ id: assembly.id, slug: assembly.slug, links: webLinks(assembly.links) }]} bind:place>
      {#snippet actions()}<HubFavoriteButton kind="assemblies" id={assembly.id} title={assembly.name} favorited={assembly.favorited} />{/snippet}
    </DetailHeader>
    <div class="stack">
      {#if assembly.banner_image?.url}
        <img class="banner" src={assembly.banner_image.url} alt="" loading="lazy" />
      {/if}
      {#if assembly.assembly_location || place?.subtitle}
        <p><Icon name="geo-alt" label={t({ de: "Ort", en: "Location" })} /> {[assembly.assembly_location, place?.subtitle].filter(Boolean).join(" · ")}</p>
      {/if}
      <Contacts {url} label={t({ de: "Kontakte", en: "Contacts" })} />
      <TagList tags={assembly.tags} />
      {#if assembly.description}<p class="desc">{pickTranslated(assembly.description)}</p>{/if}
      <LinkList links={webLinks(assembly.links)} />

      {#if members.length}
        <h2 class="headline">{t({ de: "Habitat-Mitglieder", en: "Habitat members" })}</h2>
        {@render assemblyList(members)}
      {/if}
      {#if parent}
        <h2 class="headline">{t({ de: "Habitat", en: "Member of Habitat" })}</h2>
        {@render assemblyList([parent])}
      {/if}
      {#if ownProjects.length}
        <h2 class="headline">{t({ de: "Assembly-Projekte", en: "Projects" })}</h2>
        <ul class="list">
          {#each ownProjects as p (p.id)}
            <ListEntry href={href("projects", p.id)} title={p.name} lines={at(p.location)}>
              {#snippet actions()}<HubFavoriteButton kind="projects" id={p.id} title={p.name} favorited={p.favorited} />{/snippet}
            </ListEntry>
          {/each}
        </ul>
      {/if}
      {#if rooms.length}
        <h2 class="headline">{t({ de: "Assembly-Räume", en: "Rooms" })}</h2>
        <ul class="list">
          {#each rooms as r (r.id)}<ListEntry href={href("rooms", r.id)} title={r.name} lines={roomLines(r)} />{/each}
        </ul>
      {/if}
      {#if sessions.length}
        <h2 class="headline">{t({ de: "Assembly-Veranstaltungen", en: "Events" })}</h2>
        <SessionSections {sessions} />
      {/if}
      <Async load={() => listBadges(id).catch(() => [])}>
        {#snippet children(badges)}
          {#if badges.length}
            <h2 class="headline">{t({ de: "Assembly-Badges", en: "Badges" })}</h2>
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
  p {
    margin: 0;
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
