<!-- Bild eines Badges, sonst sein Symbol (Bootstrap Icons) -->
<script lang="ts">
  import type { Badge } from "$lib/api/types";
  import Icon from "$lib/ui/Icon.svelte";

  let { badge, owned = false, large = false }: { badge: Pick<Badge, "image" | "symbol">; owned?: boolean; large?: boolean } = $props();
  let broken = $state(false);
</script>

<span class="art" class:owned class:large>
  {#if badge.image?.url && !broken}
    <img src={badge.image.url} alt="" loading="lazy" onerror={() => (broken = true)} />
  {:else}
    <Icon name={badge.symbol || "award"} />
  {/if}
</span>

<style>
  .art {
    --size: 4rem;
    flex: none;
    width: var(--size);
    height: var(--size);
    display: grid;
    place-items: center;
    font-size: calc(var(--size) * 0.55);
    color: var(--c-secondary);
  }
  .large {
    --size: 7rem;
  }
  .owned {
    color: var(--c-primary);
  }
  img {
    max-width: var(--size);
    max-height: var(--size);
    border-radius: var(--radius);
  }
</style>
