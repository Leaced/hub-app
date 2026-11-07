<!--
  Lädt Daten und zeigt Lade-/Fehlerzustand an.
  <Async load={() => listAssemblies()}>{#snippet children(data)} … {/snippet}</Async>
-->
<script lang="ts" generics="T">
  import type { Snippet } from "svelte";
  import { t } from "$lib/core/i18n";
  import Button from "./Button.svelte";
  import Spinner from "./Spinner.svelte";

  let { load, children }: { load: () => Promise<T>; children: Snippet<[T]> } = $props();

  let state = $state<{ status: "loading" } | { status: "ok"; data: T } | { status: "error"; error: string }>({
    status: "loading",
  });

  async function run() {
    state = { status: "loading" };
    try {
      state = { status: "ok", data: await load() };
    } catch (e) {
      state = { status: "error", error: e instanceof Error ? e.message : String(e) };
    }
  }

  $effect(() => {
    run();
  });
</script>

{#if state.status === "loading"}
  <div class="loading"><Spinner label={t({ de: "Lädt …", en: "Loading …" })} /></div>
{:else if state.status === "error"}
  <div class="stack" role="alert">
    <p>{t({ de: "Konnte nicht geladen werden:", en: "Could not load:" })} <span class="muted">{state.error}</span></p>
    <div><Button variant="ghost" icon="arrow-clockwise" onclick={run}>{t({ de: "Nochmal", en: "Retry" })}</Button></div>
  </div>
{:else}
  {@render children(state.data)}
{/if}

<style>
  .loading {
    display: flex;
    justify-content: center;
    padding: var(--space-5) 0;
  }
</style>
