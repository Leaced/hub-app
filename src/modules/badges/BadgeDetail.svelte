<!-- Ein Badge, wie badges/detail.html.j2 im Hub: Bild, Fundort, Assembly, Kategorie, Beschreibung. -->
<script lang="ts">
  import { getBadge, listBadges, listMyBadges } from "$lib/api/hub";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { loadAssembly } from "$lib/hub/lists";
  import Async from "$lib/ui/Async.svelte";
  import DetailHeader from "$lib/ui/DetailHeader.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import BadgeArt from "./BadgeArt.svelte";
  import BadgeTile from "./BadgeTile.svelte";

  let { id }: { id: string } = $props();

  async function load() {
    const badge = await getBadge(id);
    // Beiwerk: Fehlt etwas davon, erscheint das Badge trotzdem
    const [assembly, siblings, mine] = await Promise.all([
      loadAssembly(badge.assembly_id).catch(() => null),
      listBadges(badge.assembly_id).catch(() => []),
      listMyBadges().catch(() => []),
    ]);
    return { badge, assembly, others: siblings.filter((b) => b.id !== id), mine: new Set(mine.map((b) => b.id)) };
  }
</script>

<Async {load} keep="badge-{id}">
  {#snippet children({ badge: b, assembly, others, mine })}
    {@const about = pickTranslated(b.description)}
    {@const category = b.category}
    {@const meaning = pickTranslated(category?.description)}
    <DetailHeader
      title={b.name}
      url={hubLinks(getEvent(settings.eventId), settings.lang).badge(b.id)}
      about={b.location ?? ""}
      places={assembly ? [{ id: assembly.id, slug: assembly.slug }] : []}
    />
    <div class="stack">
      <div class="top">
        <BadgeArt badge={b} owned={mine.has(b.id)} large />
        <ul class="facts">
          {#if mine.has(b.id)}<li class="have"><Icon name="check-circle-fill" /> {t({ de: "Hast du", en: "You have it" })}</li>{/if}
          {#if b.location}<li><Icon name="geo-alt-fill" label={t({ de: "Wo es das gibt", en: "Where to get it" })} /> {b.location}</li>{/if}
          {#if assembly}<li><Icon name="person-arms-up" label="Assembly" /> <a href={href("assemblies", assembly.id)}>{assembly.name}</a></li>{/if}
          {#if category?.name}
            <li>
              <span class="tag"><Icon name={category.symbol || "tag"} label={t({ de: "Kategorie", en: "Category" })} /> {category.name}</span>
              {#if meaning}<span class="small muted meaning">{meaning}</span>{/if}
            </li>
          {/if}
        </ul>
      </div>
      {#if about}<p class="text">{about}</p>{/if}

      {#if others.length}
        <h2 class="headline">{t({ de: "Mehr von dieser Assembly", en: "More from this assembly" })}</h2>
        <div class="grid">
          {#each others as o (o.id)}<BadgeTile badge={o} owned={mine.has(o.id)} mark />{/each}
        </div>
      {/if}
    </div>
  {/snippet}
</Async>

<style>
  .top {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
  }
  .facts {
    flex: 1 1 12rem;
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
    overflow-wrap: anywhere;
  }
  .facts a {
    padding-block: 0.4rem;
  }
  .have {
    color: var(--c-primary);
    font-weight: 700;
  }
  .tag {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    padding: 0.1rem var(--space-2);
    background: var(--c-tag);
    border: 1px solid var(--c-tag-border);
    border-radius: var(--radius);
    font-size: var(--fs-small);
  }
  .meaning {
    display: block;
    margin-top: var(--space-1);
  }
  .text {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 8.75rem), 1fr));
    gap: var(--space-2);
  }
</style>
