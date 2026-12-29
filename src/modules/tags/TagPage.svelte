<!-- Alles mit einem Tag, wie /tag/<name>/ im Hub (tag.html.j2): Assemblies, Veranstaltungen, Projekte. -->
<script lang="ts">
  import { untrack } from "svelte";
  import type { Assembly, Project } from "$lib/api/types";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { loadHubFavorites } from "$lib/hub/favorites.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { loadList } from "$lib/hub/lists";
  import { hasTag } from "$lib/hub/tags";
  import { scheduleState } from "$lib/schedule/sync.svelte";
  import Async from "$lib/ui/Async.svelte";
  import DetailHeader from "$lib/ui/DetailHeader.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import ListEntry from "$lib/ui/ListEntry.svelte";
  import SessionSections from "../schedule/SessionSections.svelte";

  let { params }: { params: string[] } = $props();
  const tag = $derived(params[0] ?? "");
  const event = $derived(getEvent(settings.eventId));

  interface Data {
    assemblies: Assembly[];
    projects: Project[];
  }
  async function load(update: (data: Data) => void): Promise<Data> {
    const data: Data = { assemblies: [], projects: [] };
    const show = (part: Partial<Data>) => update({ ...Object.assign(data, part) });
    const [assemblies, projects] = await Promise.all([loadList("assemblies", (l) => show({ assemblies: l })), loadList("projects", (l) => show({ projects: l }))]);
    return Object.assign(data, { assemblies, projects });
  }
  $effect(() => {
    void event.id;
    untrack(() => {
      void loadHubFavorites("assemblies");
      void loadHubFavorites("projects");
    });
  });

  const sessions = $derived((scheduleState.schedule?.sessions ?? []).filter((s) => hasTag(s.tags, tag)));
  const place = (text: string | null | undefined) => (text ? [{ icon: "geo-alt", label: t({ de: "Ort", en: "Location" }), text }] : []);
</script>

<DetailHeader title={tag} url={hubLinks(event, settings.lang).tag(tag)} />
<div class="stack">
  <Async {load} keep="tags">
    {#snippet children({ assemblies, projects })}
      {@const a = assemblies.filter((x) => hasTag(x.tags, tag))}
      {@const p = projects.filter((x) => hasTag(x.tags, tag))}
      {#if a.length}
        <h2 class="headline">Assemblies</h2>
        <ul class="list">
          {#each a as x (x.id)}
            <ListEntry href={href("assemblies", x.id)} title={x.name} lines={place(x.assembly_location)}>
              {#snippet actions()}<HubFavoriteButton kind="assemblies" id={x.id} title={x.name} favorited={x.favorited} />{/snippet}
            </ListEntry>
          {/each}
        </ul>
      {/if}
      {#if sessions.length}
        <h2 class="headline">{t({ de: "Veranstaltungen", en: "Events" })}</h2>
        <SessionSections {sessions} />
      {/if}
      {#if p.length}
        <h2 class="headline">{t({ de: "Projekte", en: "Projects" })}</h2>
        <ul class="list">
          {#each p as x (x.id)}
            <ListEntry href={href("projects", x.id)} title={x.name} lines={place(x.location)}>
              {#snippet actions()}<HubFavoriteButton kind="projects" id={x.id} title={x.name} favorited={x.favorited} />{/snippet}
            </ListEntry>
          {/each}
        </ul>
      {/if}
      {#if !a.length && !p.length && !sessions.length}
        <p class="muted">{t({ de: "Keine Einträge mit diesem Tag.", en: "No entries with this tag." })}</p>
      {/if}
    {/snippet}
  </Async>
</div>
