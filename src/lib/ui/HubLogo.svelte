<!--
  Logo der Veranstaltung aus dem Hub (wie components/logo.html.j2). Als <img> eingebunden,
  damit eingebettete Skripte nicht laufen; Farben aus `currentColor`/CSS-Variablen werden
  durch die Textfarbe des Designs ersetzt. Ohne (ladbares) Logo: `fallback`.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { hubMeta, svgDataUrl, themeTextColor } from "$lib/hub/meta.svelte";

  let { eventId, alt = "", height = "3.125rem", fallback }: { eventId: string; alt?: string; height?: string; fallback?: Snippet } = $props();

  let color = $state("");
  let failed = $state(false);

  $effect(() => {
    // Neu einfärben, wenn Design oder Logo wechseln (Design wird in App.svelte gesetzt)
    void settings.theme;
    void hubMeta.logoSvg;
    failed = false;
    const id = requestAnimationFrame(() => (color = themeTextColor()));
    return () => cancelAnimationFrame(id);
  });

  const src = $derived(hubMeta.eventId === eventId && hubMeta.logoSvg && color ? svgDataUrl(hubMeta.logoSvg, color) : "");
</script>

{#if src && !failed}
  <img class="hub-logo" {src} {alt} style:height onerror={() => (failed = true)} />
{:else if fallback}
  {@render fallback()}
{/if}

<style>
  .hub-logo {
    display: block;
    width: auto;
    max-width: 100%;
    object-fit: contain;
    object-position: left center;
  }
</style>
