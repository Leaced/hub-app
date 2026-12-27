<!--
  Willkommen: wie die Startseite des Hubs – Logo der Veranstaltung, Eckdaten, die wichtigsten
  Aktionen und darunter die Meta-Navigation (/metanav/) als Raster mit den Grafiken der
  Dienste (wie metanav.html.j2 im Hub: 3 Spalten, hell/dunkel je nach Design).
-->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { navigate } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { hubMeta, svgDataUrl } from "$lib/hub/meta.svelte";
  import HubLogo from "$lib/ui/HubLogo.svelte";
  import { openExternal } from "$lib/hub/web";
  import Button from "$lib/ui/Button.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import { THEMES, resolveTheme } from "$themes/index";
  import { hubSite } from "$lib/hub/site.svelte";
  import { features } from "$lib/hub/features.svelte";
  import HubContent from "$lib/ui/HubContent.svelte";

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();

  const event = $derived(getEvent(settings.eventId));
  const conf = $derived(hubMeta.eventId === event.id ? hubMeta.conference : null);
  const dark = $derived((THEMES.find((x) => x.id === resolveTheme(settings.theme, settings.eventId))?.scheme ?? "dark") === "dark");

  const fmt = (d: string) =>
    new Date(d.length <= 10 ? d + "T12:00:00" : d).toLocaleDateString(settings.lang === "de" ? "de-DE" : "en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  const start = $derived(conf?.start ?? event.start);

  // Inhalt der Hub-Startseite (geladen in App.svelte über site.svelte.ts, offline zwischengespeichert)
  const welcome = $derived(hubSite.key === `${event.id}:${settings.lang}` ? hubSite.site?.content : null);
  const hasSchedule = $derived(!(features.eventId === event.id && features.flags["data:schedule"] === false));
  const end = $derived(conf?.end ?? event.end);
</script>

<PageHeader title={t({ de: "Willkommen!", en: "Welcome!" })} />

<!-- Aufbau wie im Hub: Inhalt als Karte. Ohne Hub-Inhalt (offline, noch nicht öffentlich) Logo und Eckdaten. -->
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

<div class="actions">
  <Button icon="qr-code-scan" onclick={() => navigate("badges", "scan")}>{t({ de: "Badge scannen", en: "Scan badge" })}</Button>
  {#if hasSchedule}
    <Button variant="ghost" icon="calendar-week" onclick={() => navigate("schedule")}>{t({ de: "Fahrplan", en: "Schedule" })}</Button>
  {/if}
</div>

{#if welcome}
  <section class="welcome" aria-label={t({ de: "Aus dem Hub", en: "From the Hub" })}>
    <HubContent html={welcome} />
  </section>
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
  /* wie .hub-card */
  .welcome {
    margin: 0 0 var(--space-5);
    padding: var(--space-3) var(--space-4);
    background: var(--c-surface);
    border-radius: var(--radius-lg);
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
  .actions {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr));
    gap: var(--space-2);
    max-width: 30rem;
    margin-bottom: var(--space-3);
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
