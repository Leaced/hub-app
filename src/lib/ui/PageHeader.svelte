<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import { t } from "$lib/core/i18n";
  let { title, back, actions }: { title: string; back?: string; actions?: Snippet } = $props();
</script>

<header class="page-header row">
  {#if back}<a class="back" href={back} aria-label={t({ de: "Zurück", en: "Back" })}><Icon name="arrow-left" /></a>{/if}
  <h1 class="grow" tabindex="-1">{title}</h1>
  {#if actions}{@render actions()}{/if}
</header>

<style>
  .page-header {
    margin-bottom: var(--space-3);
    flex-wrap: nowrap;
  }
  h1 {
    margin: 0;
  }
  .back {
    font-size: 1.4rem;
    color: var(--c-text);
    padding: var(--space-1);
  }
</style>
