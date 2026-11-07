<script lang="ts">
  import type { Badge } from "$lib/api/types";
  import { pickTranslated } from "$lib/core/i18n";
  import Icon from "$lib/ui/Icon.svelte";

  let { badge, owned = false }: { badge: Badge; owned?: boolean } = $props();
  let open = $state(false);
</script>

<button class="tile" class:owned onclick={() => (open = !open)} aria-expanded={open}>
  <div class="art">
    {#if badge.image?.url}
      <img src={badge.image.url} alt="" loading="lazy" />
    {:else}
      <Icon name={badge.symbol || "award"} />
    {/if}
  </div>
  <strong class="name">{badge.name}</strong>
  {#if open}
    {#if badge.description}<span class="small">{pickTranslated(badge.description)}</span>{/if}
    {#if badge.location}<span class="small muted"><Icon name="geo-alt" /> {badge.location}</span>{/if}
  {/if}
</button>

<style>
  .tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-2);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    text-align: center;
    cursor: pointer;
    color: var(--c-text);
  }
  .owned {
    border-color: var(--c-primary);
  }
  .art {
    width: 64px;
    height: 64px;
    display: grid;
    place-items: center;
    font-size: 2.2rem;
    color: var(--c-secondary);
  }
  .owned .art {
    color: var(--c-primary);
  }
  img {
    max-width: 64px;
    max-height: 64px;
    border-radius: var(--radius);
  }
  .name {
    font-size: var(--fs-small);
  }
</style>
