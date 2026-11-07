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
  import { openHubPage } from "$lib/hub/web";
  import Button from "$lib/ui/Button.svelte";
  import { THEMES, resolveTheme } from "$themes/index";
  import { fetchWikiPage, type WikiContent } from "$lib/hub/wiki";
  import { cachedResource } from "$lib/storage/idb";
  import HubContent from "$lib/ui/HubContent.svelte";
  import { untrack } from "svelte";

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

  // Inhalt der Hub-Startseite (Wiki-Seite „hub/start“), offline zwischengespeichert
  let welcome = $state<WikiContent | null>(null);
  $effect(() => {
    const ev = event;
    const lang = settings.lang;
    untrack(() => {
      welcome = null;
      const key = `${ev.id}:start-${lang}`;
      const apply = (v: WikiContent | null) => {
        if (getEvent(settings.eventId).id === ev.id && settings.lang === lang) welcome = v;
      };
      cachedResource(key, 6 * 60 * 60 * 1000, () => fetchWikiPage(ev, lang), apply)
        .then(apply)
        .catch(() => {});
    });
  });
  const end = $derived(conf?.end ?? event.end);
</script>

<section class="hero">
  <div class="logo">
    <HubLogo eventId={event.id} alt={conf?.name ?? event.name} height="auto">
      {#snippet fallback()}<p class="eyebrow">{event.name}</p>{/snippet}
    </HubLogo>
  </div>
  <h1 tabindex="-1">{conf?.name ?? event.motto ?? event.name}</h1>
  {#if event.motto && conf?.name}<p class="motto">{event.motto}</p>{/if}
  <p class="muted">{fmt(start)} – {fmt(end)}</p>
</section>

<div class="actions">
  <Button icon="qr-code-scan" onclick={() => navigate("badges", "scan")}>{t({ de: "Badge scannen", en: "Scan badge" })}</Button>
  <Button variant="ghost" icon="calendar-event" onclick={() => navigate("schedule", "now")}>
    {t({ de: "Events (Jetzt)", en: "Events (now)" })}
  </Button>
</div>

{#if welcome}
  <section class="welcome" aria-label={t({ de: "Aus dem Hub", en: "From the Hub" })}>
    <HubContent html={welcome.html} />
  </section>
{/if}

{#if hubMeta.metanav.length && hubMeta.eventId === event.id}
  <h2>{t({ de: "Rund um die Veranstaltung", en: "Around the event" })}</h2>
  <ul class="metanav">
    {#each hubMeta.metanav as item (item.slug)}
      {@const title = settings.lang === "de" ? item.title_de || item.title_en : item.title_en || item.title_de}
      {@const graphic = dark ? item.graphic_dark || item.graphic_light : item.graphic_light}
      <li>
        {#if item.enabled && item.url}
          <button class="tile" onclick={() => openHubPage(item.url)} title={title}>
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
    margin: var(--space-4) 0;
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
  h1 {
    margin: var(--space-1) 0 var(--space-2);
  }
  .motto {
    margin: 0;
    color: var(--c-heading-2);
    font-family: var(--font-heading);
    font-size: 1.4rem;
  }
  .actions {
    display: grid;
    gap: var(--space-2);
    max-width: 22rem;
    margin-bottom: var(--space-5);
  }
  .metanav {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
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
