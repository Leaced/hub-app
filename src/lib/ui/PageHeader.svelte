<!--
  Titel und Aktionen einer Seite. Zurück geht es mit der Geste bzw. Taste des Systems. Alles erscheint in der oberen Leiste
  (header.svelte.ts → Nav.svelte). Nur auf Detailseiten (detail) steht der volle Titel
  zusätzlich als Überschrift im Inhalt, die Leiste zeigt dann den Bereich.
-->
<script lang="ts">
  import { onDestroy, type Snippet } from "svelte";
  import { header, type PageAction } from "./header.svelte";

  let { title, detail = false, actions, menu }: { title: string; detail?: boolean; actions?: Snippet; menu?: PageAction[] } = $props();
  const owner = {};
  $effect.pre(() => header.set(owner, { title, detail, actions, menu }));
  onDestroy(() => header.clear(owner));
</script>

{#if detail}<h1 class="headline" tabindex="-1">{title}</h1>{/if}

<style>
  h1 {
    margin: 0 0 var(--space-3);
    overflow-wrap: anywhere;
  }
</style>
