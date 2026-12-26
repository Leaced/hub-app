<!--
  Lädt Daten und zeigt Lade-/Fehlerzustand an.
  <Async load={() => listAssemblies()}>{#snippet children(data)} … {/snippet}</Async>
  keep="name": Geht man auf die Seite zurück, erscheint sofort der letzte Stand (für die
  Scroll-Position, auch ohne Netz) und wird im Hintergrund erneuert.
-->
<script module lang="ts">
  const kept = new Map<string, unknown>();
</script>

<script lang="ts" generics="T">
  import type { Snippet } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { cameBack } from "$lib/core/scroll";
  import { currentToken, settings } from "$lib/core/settings.svelte";
  import Button from "./Button.svelte";
  import Spinner from "./Spinner.svelte";

  let { load, keep, children }: { load: () => Promise<T>; keep?: string; children: Snippet<[T]> } = $props();
  // Je Veranstaltung und Konto getrennt
  const key = $derived(keep ? `${getEvent(settings.eventId).id}|${currentToken()}|${settings.lang}|${keep}` : "");

  // raw: Geladene Daten (oft Listen mit hunderten Einträgen) werden nur als Ganzes ersetzt –
  // ohne tiefe Reaktivität spart das einen Proxy je Objekt.
  let result = $state.raw<{ status: "loading" } | { status: "ok"; data: T } | { status: "error"; error: string }>({
    status: "loading",
  });

  let latest = 0;
  async function run() {
    const id = ++latest;
    const old = key && cameBack() ? kept.get(key) : undefined;
    result = old === undefined ? { status: "loading" } : { status: "ok", data: old as T };
    try {
      const data = await load();
      if (id !== latest) return;
      if (key) kept.set(key, data);
      result = { status: "ok", data };
    } catch (e) {
      if (id !== latest || old !== undefined) return; // letzter Stand bleibt stehen
      result = { status: "error", error: e instanceof Error ? e.message : String(e) };
    }
  }

  $effect(() => {
    run();
  });
</script>

{#if result.status === "loading"}
  <div class="loading"><Spinner label={t({ de: "Lädt …", en: "Loading …" })} /></div>
{:else if result.status === "error"}
  <div class="stack" role="alert">
    <p>{t({ de: "Konnte nicht geladen werden:", en: "Could not load:" })} <span class="muted">{result.error}</span></p>
    <div><Button variant="ghost" icon="arrow-clockwise" onclick={run}>{t({ de: "Nochmal", en: "Retry" })}</Button></div>
  </div>
{:else}
  {@render children(result.data)}
{/if}

<style>
  .loading {
    display: flex;
    justify-content: center;
    padding: var(--space-5) 0;
  }
</style>
