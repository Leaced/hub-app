<!-- Kachel eines Badges, führt zu seiner Seite (BadgeDetail) -->
<script lang="ts">
  import type { Badge } from "$lib/api/types";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import BadgeArt from "./BadgeArt.svelte";

  let { badge, owned = false, mark = false }: { badge: Badge; owned?: boolean; /** Häkchen an eigenen Badges (Liste mit fremden) */ mark?: boolean } = $props();
</script>

<a class="tile" class:owned href={href("badges", "b", badge.id)}>
  {#if owned && mark}<span class="mark"><Icon name="check-circle-fill" label={t({ de: "Hast du", en: "You have it" })} /></span>{/if}
  <BadgeArt {badge} {owned} />
  <strong class="name">{badge.name}</strong>
</a>

<style>
  .tile {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
    padding: var(--space-3) var(--space-2);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    text-align: center;
    text-decoration: none;
    color: var(--c-text);
  }
  .owned {
    border-color: var(--c-primary);
  }
  .mark {
    position: absolute;
    top: var(--space-1);
    right: var(--space-2);
    color: var(--c-primary);
  }
  .name {
    max-width: 100%;
    font-size: var(--fs-small);
    overflow-wrap: anywhere;
  }
</style>
