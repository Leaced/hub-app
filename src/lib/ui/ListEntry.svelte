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

<li class="entry box">
  <a class="entry-body" {href}>
    <span class="entry-title">{title}{#if badge}&nbsp;<span class="accent"><Icon name={badge.icon} label={badge.label} /></span>{/if}</span>
    {#each lines as l, i (i)}
      <span class="small muted"><Icon name={l.icon} label={l.label} /> {l.text}</span>
    {/each}
    {#if tags.length}<span class="small accent">#{tags.join(" #")}</span>{/if}
  </a>
  {@render actions?.()}
</li>

<style>
  .accent {
    color: var(--c-secondary);
  }
</style>
