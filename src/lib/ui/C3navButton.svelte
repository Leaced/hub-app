<!--
  „Weg in c3nav“: erscheint nur, wenn c3nav den Ort kennt ($lib/hub/c3nav.ts). Öffnet die
  c3nav-App, falls installiert, sonst den Browser (openExternal in $lib/hub/web.ts).
  places: mögliche Orte, der erste Treffer zählt (z. B. Raum, sonst Assembly).
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { settings } from "$lib/core/settings.svelte";
  import { findPlace, type C3navPlace, type PlaceHint } from "$lib/hub/c3nav";
  import { openExternal } from "$lib/hub/web";
  import Button from "./Button.svelte";

  let { places }: { places: PlaceHint[] } = $props();
  let place = $state<C3navPlace | null>(null);
  let run = 0;
  // Nur bei wirklich anderem Ort neu suchen, nicht bei jedem Auffrischen der Daten
  const key = $derived(JSON.stringify([settings.eventId, settings.lang, places]));

  $effect(() => {
    void key;
    untrack(async () => {
      const id = ++run;
      place = null;
      for (const hint of places) {
        const found = await findPlace(getEvent(settings.eventId), settings.lang, hint).catch(() => null);
        if (id !== run) return;
        if (found) return void (place = found);
      }
    });
  });
</script>

{#if place}
  {@const p = place}
  <div class="c3nav">
    <Button variant="ghost" icon="map" onclick={() => openExternal(p.url)}>{t({ de: "Weg in c3nav", en: "Find in c3nav" })}</Button>
    {#if p.title || p.subtitle}<span class="small muted">{[p.title, p.subtitle].filter(Boolean).join(" · ")}</span>{/if}
  </div>
{/if}

<style>
  .c3nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
  }
</style>
