<!-- Stern für Assemblies/Projekte. Nur mit API-Token sichtbar (Favoriten gehören zum Hub-Konto). -->
<script lang="ts">
  import type { FavoriteKind } from "$lib/api/hub";
  import { currentToken } from "$lib/core/settings.svelte";
  import { changeHubFavorite, isFavorite } from "$lib/hub/favorites.svelte";
  import StarButton from "./StarButton.svelte";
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
  <StarButton {on} {title} failed={error} onclick={toggle} />
{/if}
