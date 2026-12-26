<!--
  Eintrag einer Liste (Projekte, Assemblies): ein Kasten mit Link und Favoriten-Stern darin,
  gleich aufgebaut wie die Einträge im Fahrplan (SessionItem). Nur als Kind einer <ul>.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";

  let {
    href,
    title,
    badge,
    lines = [],
    tags = [],
    actions,
  }: {
    href: string;
    title: string;
    /** Symbol hinter dem Namen, z. B. „offiziell“ */
    badge?: { icon: string; label: string };
    lines?: { icon: string; label: string; text: string }[];
    tags?: string[];
    actions?: Snippet;
  } = $props();
</script>

<li class="entry">
  <a class="body" {href}>
    <span class="title">{title}{#if badge}&nbsp;<span class="mark"><Icon name={badge.icon} label={badge.label} /></span>{/if}</span>
    {#each lines as l, i (i)}
      <span class="small muted"><Icon name={l.icon} label={l.label} /> {l.text}</span>
    {/each}
    {#if tags.length}<span class="small tags">#{tags.join(" #")}</span>{/if}
  </a>
  {@render actions?.()}
</li>

<style>
  .entry {
    display: flex;
    align-items: flex-start;
    gap: var(--space-1);
    min-width: 0;
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    /* Lange Listen: Einträge außerhalb des Bildschirms erst beim Scrollen aufbauen */
    content-visibility: auto;
    contain-intrinsic-size: auto 5rem;
  }
  .body {
    flex: 1;
    min-width: 0;
    min-height: 2.75rem;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    gap: 2px;
    padding: var(--space-2) var(--space-3);
    color: var(--c-text);
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .body:hover .title {
    text-decoration: underline;
  }
  .title {
    font-weight: 700;
    color: var(--c-text-strong);
  }
  .mark {
    color: var(--c-secondary);
  }
  .tags {
    color: var(--c-secondary);
  }
</style>
