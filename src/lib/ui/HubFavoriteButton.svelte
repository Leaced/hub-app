<!-- Stern für Assemblies/Projekte. Nur mit API-Token sichtbar (Favoriten gehören zum Hub-Konto). -->
<script lang="ts">
  import type { FavoriteKind } from "$lib/api/hub";
  import { t } from "$lib/core/i18n";
  import { currentToken } from "$lib/core/settings.svelte";
  import { changeHubFavorite, isFavorite } from "$lib/hub/favorites.svelte";
  import Icon from "./Icon.svelte";
  import { dropUndo, offerUndo } from "./undo.svelte";

  let { kind, id, title, favorited }: { kind: FavoriteKind; id: string; title: string; favorited: boolean | null | undefined } = $props();
  const on = $derived(isFavorite(kind, id, favorited));
  let error = $state(false);

  async function save(item: string, to: boolean) {
    error = false;
    try {
      await changeHubFavorite(kind, item, to);
    } catch {
      error = true;
    }
  }

  async function toggle(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const [was, k, item] = [on, `${kind}:${id}`, id];
    if (was) offerUndo(k, title, () => save(item, true));
    else dropUndo(k);
    await save(item, !was);
  }
</script>

{#if currentToken()}
  <button
    class="fav"
    class:on
    class:error
    aria-pressed={on}
    aria-label={t({ de: `Favorit: ${title}`, en: `Favourite: ${title}` })}
    title={error ? t({ de: "Konnte nicht gespeichert werden", en: "Could not be saved" }) : undefined}
    onclick={toggle}
  >
    <Icon name={on ? "star-fill" : "star"} />
  </button>
{/if}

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
  .fav.error {
    color: var(--c-danger);
  }
</style>
