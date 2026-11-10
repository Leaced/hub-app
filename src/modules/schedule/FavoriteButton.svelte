<script lang="ts">
  import { t } from "$lib/core/i18n";
  import Icon from "$lib/ui/Icon.svelte";
  import { favorites, toggleFavorite } from "$lib/schedule/sync.svelte";

  let { guid, title }: { guid: string; title: string } = $props();
  const on = $derived(favorites.ids.includes(guid));
</script>

<button
  class="fav"
  class:on
  aria-pressed={on}
  aria-label={t({ de: `Favorit: ${title}`, en: `Favourite: ${title}` })}
  onclick={() => toggleFavorite(guid)}
>
  <Icon name={on ? "star-fill" : "star"} />
</button>

<style>
  .fav {
    width: 2.75rem;
    height: 2.75rem;
    flex: none;
    display: grid;
    place-items: center;
    background: none;
    border: 0;
    color: var(--c-text-muted);
    font-size: 1.25rem;
    cursor: pointer;
  }
  .fav.on {
    color: var(--c-warning);
  }
</style>
