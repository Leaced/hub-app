<!-- Tags eines Eintrags (#diy #musik); jeder führt zu allem, was denselben Tag hat (Modul tags, im Hub /tag/<name>/). -->
<script lang="ts">
  import { href } from "$lib/core/router.svelte";
  import { tagsOf } from "$lib/hub/tags";

  let { tags }: { tags: unknown } = $props();
  const list = $derived(tagsOf(tags));
</script>

{#if list.length}
  <ul class="small" aria-label="Tags">
    {#each list as tag (tag)}<li><a href={href("tags", tag)}><span aria-hidden="true">#</span><bdi>{tag}</bdi></a></li>{/each}
  </ul>
{/if}

<style>
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    min-width: 0;
    max-width: 100%;
  }
  a {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    min-height: 1.75rem; /* dicht wie Fließtext, aber noch gut zu treffen */
    color: var(--c-text-muted);
    text-decoration: none;
  }
  bdi {
    min-width: 0;
  }
  a:hover {
    text-decoration: underline;
  }
</style>
