<!-- Ein Eintrag einer Tauschbörse (exchanges/view.html.j2), nur lesend. Route: #/exchanges/<slug>/<nummer> -->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href, navigate } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { loadExchangeEntry, type ExchangeEntry } from "$lib/hub/exchanges";
  import { hubLinks } from "$lib/hub/links";
  import { openExternal } from "$lib/hub/web";
  import { hubActions } from "$lib/ui/actions";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import HubContent from "$lib/ui/HubContent.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import { when } from "./format";
  import { presetCategory } from "./view.svelte";

  let { slug, id }: { slug: string; id: string } = $props();
  const event = $derived(getEvent(settings.eventId));
  const url = $derived(hubLinks(event, settings.lang).exchangeEntry(slug, id));
  const load = (update: (e: ExchangeEntry | null) => void) => loadExchangeEntry(event, settings.lang, slug, id, update);

  /** Gemeldet wird der Eintrag selbst, nicht nur seine Adresse */
  const menu = (e: ExchangeEntry) =>
    hubActions(event, url, e.title, [e.type, e.category].filter(Boolean).join(" · ")).map((a) => (a.id === "report" && e.report ? { ...a, run: () => openExternal(e.report) } : a));

  function showCategory(category: string) {
    presetCategory(slug, category);
    navigate("exchanges", slug);
  }
</script>

<Async {load}>
  {#snippet children(e)}
    {#if !e}
      <PageHeader title={t({ de: "Tauschbörse", en: "Exchange" })} />
      <div class="stack">
        <p>{t({ de: "Diesen Eintrag gibt es nicht mehr.", en: "This entry no longer exists." })}</p>
        <div><Button variant="ghost" onclick={() => navigate("exchanges", slug)}>{t({ de: "Zur Tauschbörse", en: "Go to the exchange" })}</Button></div>
      </div>
    {:else}
      <PageHeader title={e.title} detail menu={menu(e)} />
      <article class="stack">
        <div class="tags">
          {#if e.type}<span class="tag type">{e.type}</span>{/if}
          {#if e.category}
            <button aria-label={t({ de: `Kategorie ${e.category} ansehen`, en: `View category ${e.category}` })} onclick={() => showCategory(e.category)}><span class="tag"><bdi>{e.category}</bdi></span></button>
          {/if}
          {#if e.inactive}<span class="tag">{t({ de: "inaktiv", en: "inactive" })}</span>{/if}
        </div>
        {#if e.owner.name}
          <p>
            <Icon name="person" label={t({ de: "Von", en: "By" })} />
            {#if e.owner.route}<a class="owner" href={href(e.owner.route[0], ...e.owner.route.slice(1))}><bdi>{e.owner.name}</bdi></a>{:else}<bdi>{e.owner.name}</bdi>{/if}
          </p>
        {/if}
        {#if e.html}<HubContent html={e.html} />{/if}
        <p class="small muted">
          {#if e.created}{t({ de: "Vom", en: "From" })} <time datetime={e.created}>{when(e.created)}</time>{/if}
          {#if e.until}{t({ de: "bis", en: "until" })} <time datetime={e.until}>{when(e.until)}</time>{/if}
        </p>
      </article>
    {/if}
  {/snippet}
</Async>

<style>
  p {
    margin: 0;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--space-2);
    min-height: 2.75rem;
  }
  .tags button {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    min-width: 2.75rem;
    min-height: 2.75rem;
    padding: 0;
    background: none;
    border: 0;
    color: inherit;
    text-align: start;
    cursor: pointer;
  }
  .tag {
    max-width: 100%;
    padding: 0.1rem var(--space-2);
    background: var(--c-tag);
    border: 1px solid var(--c-tag-border);
    border-radius: var(--radius);
    font-size: var(--fs-small);
  }
  .type {
    background: var(--c-primary);
    border-color: var(--c-primary);
    color: var(--c-on-primary);
  }
  .owner {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
  }
</style>
