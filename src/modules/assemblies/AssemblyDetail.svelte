<script lang="ts">
  import { getAssembly, listBadges } from "$lib/api/hub";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { openExternal, openHubPage } from "$lib/hub/web";
  import Async from "$lib/ui/Async.svelte";
  import C3navButton from "$lib/ui/C3navButton.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import BadgeTile from "../badges/BadgeTile.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import { hubLinks } from "$lib/hub/links";

  let { id }: { id: string } = $props();

  const load = async () => {
    const [assembly, badges] = await Promise.all([getAssembly(id), listBadges(id).catch(() => [])]);
    return { assembly, badges };
  };
</script>

<Async {load}>
  {#snippet children({ assembly, badges })}
    <PageHeader title={assembly.name} detail back={href("assemblies")}>
      {#snippet actions()}<HubFavoriteButton kind="assemblies" id={assembly.id} title={assembly.name} favorited={assembly.favorited} />{/snippet}
    </PageHeader>
    <div class="stack">
      {#if assembly.banner_image?.url}
        <img class="banner" src={assembly.banner_image.url} alt="" loading="lazy" />
      {/if}
      {#if assembly.assembly_location}<p><Icon name="geo-alt" /> {assembly.assembly_location}</p>{/if}
      <C3navButton places={[{ id: assembly.id, slug: assembly.slug, links: assembly.links }]} />
      {#if assembly.description}<p class="desc">{pickTranslated(assembly.description)}</p>{/if}
      {#if assembly.tags?.length}<p class="muted small">#{assembly.tags.join(" #")}</p>{/if}

      {#if assembly.links?.length}
        <ul class="links">
          {#each assembly.links as link}
            <li><button class="linkbtn" onclick={() => openExternal(link.url)}><Icon name="box-arrow-up-right" /> {link.title || link.url}</button></li>
          {/each}
        </ul>
      {/if}

      {#if badges.length}
        <h2>{t({ de: "Badges", en: "Badges" })}</h2>
        <div class="badges">
          {#each badges as b (b.id)}<BadgeTile badge={b} />{/each}
        </div>
      {/if}

      <div>
        <Button
          variant="ghost"
          icon="globe"
          onclick={() => openHubPage(hubLinks(getEvent(settings.eventId), settings.lang).assembly(assembly.slug))}
        >
          {t({ de: "Im Hub öffnen", en: "Open in Hub" })}
        </Button>
      </div>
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
  .links {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .linkbtn {
    background: none;
    border: 0;
    padding: var(--space-1) 0;
    color: var(--c-secondary);
    cursor: pointer;
    text-align: left;
  }
  .badges {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(8.75rem, 1fr));
    gap: var(--space-2);
  }
</style>
