<script lang="ts">
  import { listAssemblies } from "$lib/api/hub";
  import type { Assembly } from "$lib/api/types";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import Async from "$lib/ui/Async.svelte";
  import Card from "$lib/ui/Card.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import AssemblyDetail from "./AssemblyDetail.svelte";

  let { params }: { params: string[] } = $props();
  let query = $state("");

  function matches(a: Assembly, q: string): boolean {
    if (!q) return true;
    const hay = [a.name, a.slug, a.assembly_location ?? "", ...(a.tags ?? [])].join(" ").toLowerCase();
    return q
      .toLowerCase()
      .split(/\s+/)
      .every((w) => hay.includes(w));
  }
</script>

{#if params[0]}
  <AssemblyDetail id={params[0]} />
{:else}
  <PageHeader title={t({ de: "Assemblies", en: "Assemblies" })} />
  <div class="stack">
    <SearchField bind:value={query} placeholder={t({ de: "Suchen (Name, Ort, Tag)", en: "Search (name, location, tag)" })} />
    <Async load={listAssemblies}>
      {#snippet children(list)}
        {@const shown = list.filter((a) => matches(a, query))}
        <p class="muted small">{shown.length} / {list.length}</p>
        <ul class="list">
          {#each shown as a (a.id)}
            <li>
              <Card href={href("assemblies", a.id)}>
                <div class="row">
                  <strong class="grow">{a.name}</strong>
                  {#if a.is_official}<Icon name="patch-check-fill" label="offiziell" />{/if}
                </div>
                {#if a.assembly_location}<div class="muted small"><Icon name="geo-alt" /> {a.assembly_location}</div>{/if}
              </Card>
            </li>
          {/each}
        </ul>
      {/snippet}
    </Async>
  </div>
{/if}

<style>
  .list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: var(--space-2);
  }
</style>
