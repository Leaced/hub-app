<!-- Links eines Eintrags (Vortrag, Raum, Assembly, Projekt, Profil). Links aus der API vorher durch webLinks() schicken. -->
<script lang="ts">
  import { openExternal } from "$lib/hub/web";
  import Icon from "./Icon.svelte";

  let { links }: { links: { url: string; title: string }[] } = $props();
  const label = (l: { url: string; title: string }) => l.title || l.url.replace(/^(https?:\/\/(www\.)?|mailto:)/i, "").replace(/\/$/, "");
</script>

{#if links.length}
  <ul>
    {#each links as l}
      <li><button onclick={() => openExternal(l.url)}><Icon name={/^mailto:/i.test(l.url) ? "envelope" : "box-arrow-up-right"} /> {label(l)}</button></li>
    {/each}
  </ul>
{/if}

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  button {
    min-height: 2.75rem;
    max-width: 100%;
    padding: var(--space-1) 0;
    background: none;
    border: 0;
    color: var(--c-secondary);
    text-align: left;
    overflow-wrap: anywhere;
    cursor: pointer;
  }
</style>
