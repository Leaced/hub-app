<!--
  Willkommen: die Startseite des Hubs in ihren Bausteinen und deren Reihenfolge (site.svelte.ts): Streams, Texte,
  nächste Vorträge. Solange es sie nicht gibt (offline, noch nicht öffentlich), Logo und Eckdaten.
  Darunter die Meta-Navigation (/metanav/) als Raster mit den Grafiken der Dienste (metanav.html.j2).
-->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { settings } from "$lib/core/settings.svelte";
  import { hubMeta, svgDataUrl } from "$lib/hub/meta.svelte";
  import HubLogo from "$lib/ui/HubLogo.svelte";
  import { openExternal } from "$lib/hub/web";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import { THEMES, resolveTheme } from "$themes/index";
  import { hubSite } from "$lib/hub/site.svelte";
  import HubContent from "$lib/ui/HubContent.svelte";
  import HomeEvents from "./HomeEvents.svelte";
  import HomeStreams from "./HomeStreams.svelte";

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();

  const event = $derived(getEvent(settings.eventId));
  const conf = $derived(hubMeta.eventId === event.id ? hubMeta.conference : null);
  // hubSite.site: Das Design des Hubs kann mit der Startseite wechseln
  const dark = $derived((void hubSite.site, THEMES.find((x) => x.id === resolveTheme(settings.theme, settings.eventId))?.scheme ?? "dark") === "dark");

  const fmt = (d: string) =>
    new Date(d.length <= 10 ? d + "T12:00:00" : d).toLocaleDateString(settings.lang === "de" ? "de-DE" : "en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  const start = $derived(conf?.start ?? event.start);

  // Inhalt der Hub-Startseite (geladen in App.svelte über site.svelte.ts, offline zwischengespeichert)
  const welcome = $derived(hubSite.key === `${event.id}:${settings.lang}` ? hubSite.site?.content : null);
  const end = $derived(conf?.end ?? event.end);
</script>

<PageHeader title={t({ de: "Willkommen!", en: "Welcome!" })} />

{#if !welcome}
  <section class="hero">
    <div class="logo">
      <HubLogo eventId={event.id} alt={conf?.name ?? event.name} height="auto">
        {#snippet fallback()}<p class="eyebrow">{event.name}</p>{/snippet}
      </HubLogo>
    </div>
    <h2>{conf?.name ?? event.motto ?? event.name}</h2>
    <p class="muted">{fmt(start)} – {fmt(end)}</p>
  </section>
{/if}

{#if welcome}
  <div class="stack welcome">
    {#each welcome as block}
      {#if block.type === "html"}
        <section class="card"><HubContent html={block.html} /></section>
      {:else if block.type === "streams"}
        <HomeStreams rooms={block.rooms} />
      {:else}
        <HomeEvents title={block.title} slugs={block.slugs} />
      {/if}
    {/each}
  </div>
{/if}

{#if hubMeta.metanav.length && hubMeta.eventId === event.id}
  <h2 class="headline">{t({ de: "Rund um die Veranstaltung", en: "Around the event" })}</h2>
  <ul class="metanav">
    {#each hubMeta.metanav as item, i (`${item.slug}:${i}`)}
      {@const title = settings.lang === "de" ? item.title_de || item.title_en : item.title_en || item.title_de}
      {@const graphic = dark ? item.graphic_dark || item.graphic_light : item.graphic_light}
      <li>
        {#if item.enabled && item.url}
          <button class="tile" onclick={() => openExternal(item.url)} title={title}>
            {#if graphic}<img src={svgDataUrl(graphic)} alt="" />{/if}
            <span>{title}</span>
          </button>
        {:else}
          <div class="tile disabled" aria-disabled="true" title={title}>
            {#if graphic}<img src={svgDataUrl(graphic)} alt="" />{/if}
            <span>{title}</span>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .welcome {
    margin-bottom: var(--space-5);
  }
  .hero {
    padding: var(--space-4) 0;
  }
  .logo {
    width: min(100%, 22rem);
    margin-bottom: var(--space-3);
  }
  .logo :global(.hub-logo) {
    width: 100%;
  }
  .eyebrow {
    margin: 0;
    color: var(--c-primary);
    font-family: var(--font-heading);
    font-size: 1.4rem;
  }
  .hero h2 {
    margin: var(--space-1) 0 var(--space-2);
  }
  .metanav {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.625rem;
  }
  .tile {
    width: 100%;
    height: 100%;
    display: grid;
    justify-items: center;
    align-content: start;
    gap: var(--space-1);
    padding: var(--space-2);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    color: var(--c-text);
    font-size: 0.8rem;
    text-align: center;
    cursor: pointer;
  }
  .tile:hover {
    border-color: var(--c-primary);
  }
  .tile img {
    width: 100%;
    max-height: 4.5rem;
    object-fit: contain;
  }
  .tile.disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
</style>
