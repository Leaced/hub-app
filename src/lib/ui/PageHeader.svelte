<!--
  Titel, Zurück-Pfeil und Aktionen einer Seite. Alles erscheint in der oberen Leiste
  (header.svelte.ts → Nav.svelte). Nur auf Detailseiten (detail) steht der volle Titel
  zusätzlich als Überschrift im Inhalt, die Leiste zeigt dann den Bereich.
-->
<script lang="ts">
  import { onDestroy, type Snippet } from "svelte";
  import { header } from "./header.svelte";

  let { title, back, detail = false, actions }: { title: string; back?: string; detail?: boolean; actions?: Snippet } = $props();
  const owner = {};
  $effect.pre(() => header.set(owner, { title, back, detail, actions }));
  onDestroy(() => header.clear(owner));
</script>

{#if detail}<h1 class="headline" tabindex="-1">{title}</h1>{/if}

<style>
  h1 {
    margin: 0 0 var(--space-3);
    overflow-wrap: anywhere;
  }
</style>
