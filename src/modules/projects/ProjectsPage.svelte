<!-- Projekte (/projects/): Suche und Filter Favoriten, Assembly, SoP wie im Hub (components/list_projects.html.j2). -->
<script lang="ts">
  import { listAssemblies, listProjects } from "$lib/api/hub";
  import type { Project } from "$lib/api/types";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { currentToken } from "$lib/core/settings.svelte";
  import { isFavorite } from "$lib/hub/favorites.svelte";
  import Async from "$lib/ui/Async.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import ListEntry from "$lib/ui/ListEntry.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import ProjectDetail from "./ProjectDetail.svelte";

  let { params }: { params: string[] } = $props();
  let query = $state("");
  let onlyFav = $state(false);
  /** Projekt einer Assembly oder Self-organized Project (keine Assembly, Hub: Project.is_self_organized) */
  let type = $state<"" | "assembly" | "sop">("");

  const load = async () => {
    // Namen der Assemblies sind Beiwerk: ohne sie erscheint die Liste trotzdem
    const [projects, assemblies] = await Promise.all([listProjects(), listAssemblies().catch(() => [])]);
    return { projects, names: new Map(assemblies.map((a) => [a.id, a.name])) };
  };

  function matches(p: Project, names: Map<string, string>): boolean {
    if (onlyFav && !isFavorite("projects", p.id, p.favorited)) return false;
    if (type && (type === "assembly") !== !!p.assembly_id) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay = [p.name, p.location ?? "", names.get(p.assembly_id ?? "") ?? "", ...(p.tags ?? []), pickTranslated(p.description)].join(" ").toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  }

  function lines(p: Project, names: Map<string, string>) {
    const out: { icon: string; label: string; text: string }[] = [];
    const assembly = names.get(p.assembly_id ?? "");
    if (assembly) out.push({ icon: "person-arms-up", label: "Assembly", text: assembly });
    else if (!p.assembly_id) out.push({ icon: "person", label: t({ de: "Art", en: "Kind" }), text: "Self-organized Project" });
    if (p.location) out.push({ icon: "geo-alt", label: t({ de: "Ort", en: "Location" }), text: p.location });
    return out;
  }
</script>

{#if params[0]}
  <ProjectDetail id={params[0]} />
{:else}
  <PageHeader title={t({ de: "Projekte", en: "Projects" })} />
  <div class="stack">
    <SearchField bind:value={query} placeholder={t({ de: "Suchen (Name, Ort, Tag)", en: "Search (name, location, tag)" })} />
    <div class="row" role="group" aria-label="Filter">
      {#if currentToken()}
        <button class="chip" aria-pressed={onlyFav} onclick={() => (onlyFav = !onlyFav)}>
          <Icon name="star-fill" /> {t({ de: "Favoriten", en: "Favourites" })}
        </button>
      {/if}
      <button class="chip" aria-pressed={type === "assembly"} onclick={() => (type = type === "assembly" ? "" : "assembly")}>Assembly</button>
      <button class="chip" aria-pressed={type === "sop"} aria-label="SoP – Self-organized Project" onclick={() => (type = type === "sop" ? "" : "sop")}>SoP</button>
    </div>
    <Async {load} keep="projects">
      {#snippet children({ projects, names })}
        {@const shown = projects.filter((p) => matches(p, names))}
        <p class="muted small" role="status">{shown.length} / {projects.length}</p>
        <ul class="list">
          {#each shown as p (p.id)}
            <ListEntry href={href("projects", p.id)} title={p.name} lines={lines(p, names)} tags={p.tags}>
              {#snippet actions()}<HubFavoriteButton kind="projects" id={p.id} title={p.name} favorited={p.favorited} />{/snippet}
            </ListEntry>
          {/each}
        </ul>
      {/snippet}
    </Async>
  </div>
{/if}
