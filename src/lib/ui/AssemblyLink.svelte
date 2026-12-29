<!-- Link auf eine Assembly mit ihrem Namen (aus der gespeicherten Liste), solange er unbekannt ist „Zur Assembly“. -->
<script lang="ts">
  import { untrack } from "svelte";
  import type { Assembly } from "$lib/api/types";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { loadList } from "$lib/hub/lists";

  let { id }: { id: string } = $props();
  let name = $state("");
  $effect(() => {
    const want = id;
    untrack(() => {
      name = "";
      const show = (l: Assembly[]) => {
        if (want === id) name = l.find((a) => a.id === want)?.name ?? "";
      };
      loadList("assemblies", show).then(show, () => {});
    });
  });
</script>

<a href={href("assemblies", id)}>{name || t({ de: "Zur Assembly", en: "Go to assembly" })}</a>
