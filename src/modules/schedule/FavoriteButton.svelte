<script lang="ts">
  import StarButton from "$lib/ui/StarButton.svelte";
  import { dropUndo, offerUndo } from "$lib/ui/undo.svelte";
  import { favorites, setFavorite } from "$lib/schedule/sync.svelte";

  let { guid, title }: { guid: string; title: string } = $props();
  const on = $derived(favorites.ids.includes(guid));

  function toggle() {
    const [id, was] = [guid, on];
    void setFavorite(id, !was);
    if (was) offerUndo(id, title, () => setFavorite(id, true));
    else dropUndo(id);
  }
</script>

<StarButton {on} {title} onclick={toggle} />
