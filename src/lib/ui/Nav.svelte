<!--
  Navigation nach dem Vorbild des Hubs: oben eine Leiste mit Menü-Knopf und Seitentitel,
  links ein Menü mit Abschnitten (schiebt sich auf schmalen Bildschirmen herein, ist auf
  breiten dauerhaft sichtbar). Wird komplett aus der Modul-Registry erzeugt.
-->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { SECTIONS, type AppModule } from "$lib/core/modules";
  import { href, route } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { openHubPage } from "$lib/hub/web";
  import Icon from "./Icon.svelte";
  import HubTiles from "./HubTiles.svelte";
  import { tick } from "svelte";

  let { modules }: { modules: AppModule[] } = $props();
  let open = $state(false);
  let menuBtn: HTMLButtonElement | undefined = $state();
  let menuEl: HTMLElement | undefined = $state();
  const narrow = () => matchMedia("(max-width: 899px)").matches;

  const event = $derived(getEvent(settings.eventId));
  const current = $derived(modules.find((m) => m.id === (route.module || "home")));
  const sections = $derived(
    SECTIONS.map((s) => ({ ...s, items: modules.filter((m) => m.section === s.id) })).filter((s) => s.items.length),
  );

  function activate(m: AppModule, e: MouseEvent) {
    open = false;
    if (m.kind === "web") {
      e.preventDefault();
      openHubPage(m.url(event, settings.lang));
    }
  }

  // Menü schließen, wenn sich die Route ändert.
  $effect(() => {
    void route.module;
    open = false;
  });

  // Barrierefreiheit: Bei offenem Menü ist der Rest der Seite inaktiv (inert),
  // der Fokus springt ins Menü und beim Schließen zurück auf den Menü-Knopf.
  $effect(() => {
    if (!narrow()) return;
    const main = document.getElementById("main");
    if (open) {
      main?.setAttribute("inert", "");
      tick().then(() => menuEl?.querySelector<HTMLElement>("a, button")?.focus());
    } else {
      main?.removeAttribute("inert");
      if (menuEl?.contains(document.activeElement)) menuBtn?.focus();
    }
  });

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && open) {
      open = false;
      menuBtn?.focus();
    }
  }
</script>

<svelte:window {onkeydown} />

<header class="topbar">
  <button bind:this={menuBtn} class="menu-btn" aria-label={t({ de: "Menü", en: "Menu" })} aria-expanded={open} aria-controls="side-menu" onclick={() => (open = !open)}>
    <Icon name={open ? "x-lg" : "list"} />
  </button>
  <a class="title" href={href("home")}>{event.name}</a>
</header>

{#if open}
  <button class="backdrop" aria-label={t({ de: "Menü schließen", en: "Close menu" })} onclick={() => (open = false)}></button>
{/if}

<nav bind:this={menuEl} id="side-menu" class="menu" class:open aria-label={t({ de: "Hauptmenü", en: "Main menu" })}>
  <a class="brand" href={href("home")} onclick={() => (open = false)}>
    <span class="event">{event.name}</span>
    {#if event.motto}<span class="motto">{event.motto}</span>{/if}
  </a>
  <div class="hub-tiles"><HubTiles onaction={() => (open = false)} /></div>
  {#each sections as s (s.id)}
    <p class="category">{t(s.title)}</p>
    <ul>
      {#each s.items as m (m.id)}
        <li>
          <a
            href={m.kind === "native" ? href(m.id) : "#"}
            class="item"
            class:active={current?.id === m.id}
            aria-current={current?.id === m.id ? "page" : undefined}
            onclick={(e) => activate(m, e)}
          >
            <Icon name={m.icon} />
            <span class="grow">{t(m.title)}</span>
            {#if m.kind === "web"}<span class="ext" title="Hub"><Icon name="box-arrow-up-right" /></span>{/if}
          </a>
        </li>
      {/each}
    </ul>
  {/each}
</nav>

<style>
  .topbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 30;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    height: calc(var(--nav-height) + env(safe-area-inset-top));
    padding: env(safe-area-inset-top) var(--space-2) 0;
    background: var(--c-bg);
    border-bottom: 1px solid var(--c-border);
  }
  .menu-btn {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    background: none;
    border: 0;
    color: var(--c-text-strong);
    font-size: 1.5rem;
    cursor: pointer;
  }
  .title {
    text-decoration: none;
    font-family: var(--font-heading);
    font-weight: var(--fw-heading);
    font-size: 1.35rem;
    color: var(--c-text-strong);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    border: 0;
    background: rgba(0, 0, 0, 0.5);
  }
  .menu {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 50;
    width: min(86vw, 300px);
    overflow-y: auto;
    padding: calc(var(--space-4) + env(safe-area-inset-top)) var(--space-4) var(--space-5);
    background: var(--c-bg);
    border-right: 1px solid var(--c-border);
    transform: translateX(-105%);
    /* visibility: geschlossenes Menü ist für Screenreader und Tastatur unsichtbar */
    visibility: hidden;
    transition:
      transform 150ms ease-out,
      visibility 0s linear 150ms;
  }
  .menu.open {
    transform: none;
    visibility: visible;
    transition: transform 150ms ease-out;
    box-shadow: var(--shadow);
  }
  @media (prefers-reduced-motion: reduce) {
    .menu {
      transition: none;
    }
  }
  .brand {
    display: grid;
    margin-bottom: var(--space-4);
    color: var(--c-text-strong);
    text-decoration: none;
  }
  .brand .event {
    font-family: var(--font-heading);
    font-weight: var(--fw-heading);
    font-size: 1.8rem;
    line-height: 1.1;
    color: var(--c-primary);
  }
  .brand .motto {
    color: var(--c-text-muted);
    font-size: var(--fs-small);
  }
  .hub-tiles {
    margin-bottom: var(--space-3);
  }
  /* wie .hub-main-navbar__category */
  .category {
    margin: var(--space-3) 0 var(--space-1);
    color: var(--c-text-muted);
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  ul {
    list-style: none;
    margin: 0 0 var(--space-2);
    padding: 0;
  }
  /* wie .hub-main-navbar__item */
  .item {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 44px;
    padding: 6px var(--space-2) 6px 0;
    color: var(--c-text);
    text-decoration: none;
  }
  .item:hover {
    color: var(--c-secondary);
    text-decoration: none;
  }
  .item.active {
    color: var(--c-primary);
    font-weight: 700;
  }
  .item :global(.bi) {
    font-size: 1.2rem;
  }
  .ext :global(.bi) {
    font-size: 0.75rem;
    opacity: 0.6;
  }

  /* Breit: Menü dauerhaft links, kein Menü-Knopf */
  @media (min-width: 900px) {
    .menu {
      transform: none;
      visibility: visible;
      transition: none;
      width: 260px;
      box-shadow: none;
    }
    .backdrop,
    .menu-btn {
      display: none;
    }
    .topbar {
      display: none;
    }
  }
</style>
