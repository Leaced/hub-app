<script lang="ts">
  import type { Snippet } from "svelte";
  let { href, onclick, children }: { href?: string; onclick?: () => void; children: Snippet } = $props();
</script>

{#if href}
  <a class="card interactive" {href}>{@render children()}</a>
{:else if onclick}
  <button class="card interactive" {onclick}>{@render children()}</button>
{:else}
  <div class="card">{@render children()}</div>
{/if}

<style>
  .card {
    display: block;
    width: 100%;
    text-align: left;
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    padding: var(--space-3);
    color: var(--c-text);
  }
  .interactive {
    cursor: pointer;
    text-decoration: none;
  }
  .interactive:hover {
    border-color: var(--c-secondary);
    text-decoration: none;
  }
</style>
