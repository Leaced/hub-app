<!-- Navigation: unten auf schmalen Bildschirmen, seitlich auf breiten. Wird komplett aus der Modul-Registry erzeugt. -->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import type { AppModule } from "$lib/core/modules";
  import { href, route } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { openHubPage } from "$lib/hub/web";
  import Icon from "./Icon.svelte";

  let { modules }: { modules: AppModule[] } = $props();
  let moreOpen = $state(false);

  const main = $derived(modules.filter((m) => m.nav === "main"));
  const more = $derived(modules.filter((m) => m.nav === "more"));

  function activate(m: AppModule, e: MouseEvent) {
    moreOpen = false;
    if (m.kind === "web") {
      e.preventDefault();
      openHubPage(m.url(getEvent(settings.eventId), settings.lang));
    }
  }
</script>

{#snippet item(m: AppModule)}
  <a
    href={m.kind === "native" ? href(m.id) : "#"}
    class="item"
    class:active={route.module === m.id || (!route.module && m.id === "home")}
    onclick={(e) => activate(m, e)}
  >
    <Icon name={m.icon} />
    <span>{t(m.title)}</span>
    {#if m.kind === "web"}<span class="ext"><Icon name="box-arrow-up-right" /></span>{/if}
  </a>
{/snippet}

<nav class="nav" aria-label="Hauptnavigation">
  <div class="main">
    {#each main as m (m.id)}{@render item(m)}{/each}
    {#if more.length}
      <button class="item more-btn" aria-expanded={moreOpen} onclick={() => (moreOpen = !moreOpen)}>
        <Icon name="three-dots" /><span>{t({ de: "Mehr", en: "More" })}</span>
      </button>
    {/if}
  </div>
  <div class="more" class:open={moreOpen}>
    {#each more as m (m.id)}{@render item(m)}{/each}
  </div>
</nav>

<style>
  .nav {
    position: fixed;
    z-index: 10;
    background: var(--c-surface);
    border-color: var(--c-border);
  }
  .item {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--c-text-muted);
    background: none;
    border: 0;
    cursor: pointer;
    text-decoration: none;
    font-size: var(--fs-small);
  }
  .item:hover {
    text-decoration: none;
    color: var(--c-text);
  }
  .item.active {
    color: var(--c-primary);
  }
  .item :global(.bi) {
    font-size: 1.3rem;
  }
  .ext :global(.bi) {
    font-size: 0.7rem;
    opacity: 0.6;
  }

  /* Schmal: Leiste unten, "Mehr" klappt darüber auf */
  @media (max-width: 899px) {
    .nav {
      left: 0;
      right: 0;
      bottom: 0;
      border-top: 1px solid var(--c-border);
      padding-bottom: env(safe-area-inset-bottom);
    }
    .main {
      display: flex;
      height: var(--nav-height);
    }
    .main .item {
      flex: 1;
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      font-size: 0.7rem;
      min-width: 0;
    }
    .main .item span {
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .main .ext {
      display: none;
    }
    .more {
      display: none;
      position: absolute;
      bottom: 100%;
      right: 0;
      left: 0;
      background: var(--c-surface);
      border-top: 1px solid var(--c-border);
      box-shadow: var(--shadow);
      padding: var(--space-2);
    }
    .more.open {
      display: grid;
    }
    .more .item {
      padding: var(--space-3);
      font-size: 1rem;
    }
  }

  /* Breit: Seitenleiste mit allen Einträgen */
  @media (min-width: 900px) {
    .nav {
      top: 0;
      bottom: 0;
      left: 0;
      width: 220px;
      border-right: 1px solid var(--c-border);
      padding: var(--space-4) var(--space-2);
      overflow-y: auto;
    }
    .main,
    .more {
      display: grid;
      gap: 2px;
    }
    .more {
      margin-top: var(--space-4);
      padding-top: var(--space-3);
      border-top: 1px solid var(--c-border);
    }
    .item {
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius);
      font-size: 1rem;
    }
    .item.active {
      background: var(--c-surface-2);
    }
    .more-btn {
      display: none;
    }
  }
</style>
