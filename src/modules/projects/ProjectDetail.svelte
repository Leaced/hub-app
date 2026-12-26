<script lang="ts">
  import { getProject } from "$lib/api/hub";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { openExternal, openHubPage } from "$lib/hub/web";
  import Async from "$lib/ui/Async.svelte";
  import C3navButton from "$lib/ui/C3navButton.svelte";
  import Button from "$lib/ui/Button.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";

  let { id }: { id: string } = $props();
</script>

<Async load={() => getProject(id)}>
  {#snippet children(p)}
    <PageHeader title={p.name} detail back={href("projects")}>
      {#snippet actions()}<HubFavoriteButton kind="projects" id={p.id} title={p.name} favorited={p.favorited} />{/snippet}
    </PageHeader>
    <div class="stack">
      {#if p.banner_image?.url}<img class="banner" src={p.banner_image.url} alt="" loading="lazy" />{/if}
      {#if p.location}<p><Icon name="geo-alt" /> {p.location}</p>{/if}
      <C3navButton places={[{ id: p.id, slug: p.slug, links: p.links }, ...(p.assembly_id ? [{ id: p.assembly_id }] : [])]} />
      {#if p.assembly_id}<p><Icon name="person-arms-up" /> <a href={href("assemblies", p.assembly_id)}>{t({ de: "Zur Assembly", en: "Go to assembly" })}</a></p>{/if}
      {#if p.description}<p class="text">{pickTranslated(p.description)}</p>{/if}
      {#if p.tags?.length}<p class="small muted">#{p.tags.join(" #")}</p>{/if}
      {#if p.links?.length}
        <ul class="links">
          {#each p.links as l}
            <li><button class="linkbtn" onclick={() => openExternal(l.url)}><Icon name="box-arrow-up-right" /> {l.title || l.url}</button></li>
          {/each}
        </ul>
      {/if}
      <div>
        <Button variant="ghost" icon="globe" onclick={() => openHubPage(hubLinks(getEvent(settings.eventId), settings.lang).project(p.slug))}>
          {t({ de: "Im Hub öffnen", en: "Open in Hub" })}
        </Button>
      </div>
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
  .links {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .linkbtn {
    min-height: 2.75rem;
    background: none;
    border: 0;
    color: var(--c-secondary);
    cursor: pointer;
    text-align: left;
  }
</style>
