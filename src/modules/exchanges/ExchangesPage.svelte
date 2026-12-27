<!--
  Tauschbörsen des Hubs, nur lesend (siehe $lib/hub/exchanges.ts). Routen:
    #/exchanges           alle Börsen
    #/exchanges/<slug>    Einträge einer Börse mit Suche und Filtern
-->
<script module lang="ts">
  /** Suche und Filter bleiben erhalten, wenn man z. B. aus einem Profil zurückkommt */
  const view = $state({ slug: "", query: "", type: "", category: "" });
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { errorText } from "$lib/core/errors";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { cameBack } from "$lib/core/scroll";
  import { settings } from "$lib/core/settings.svelte";
  import { loadExchange, loadExchanges, PrivateError, type ExchangeEntry, type ExchangeOverview, type ExchangePage } from "$lib/hub/exchanges";
  import { hubLinks } from "$lib/hub/links";
  import { openExternal } from "$lib/hub/web";
  import { hubActions } from "$lib/ui/actions";
  import Button from "$lib/ui/Button.svelte";
  import HubContent from "$lib/ui/HubContent.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import { dayLabel, time } from "../schedule/format";

  let { params }: { params: string[] } = $props();
  const TZ = "Europe/Berlin";
  const slug = $derived(params[0] ?? "");
  const event = $derived(getEvent(settings.eventId));
  const links = $derived(hubLinks(event, settings.lang));
  const url = $derived(slug ? links.exchange(slug) : links.exchanges);

  let overview = $state.raw<ExchangeOverview | null>(null);
  let page = $state.raw<ExchangePage | null>(null);
  let error = $state("");
  let hidden = $state(false);
  let loadId = 0;

  function load() {
    const id = ++loadId;
    overview = null;
    page = null;
    error = "";
    hidden = false;
    const fail = (e: unknown) => {
      if (id !== loadId) return;
      hidden = e instanceof PrivateError;
      error = errorText(e);
    };
    if (slug) {
      const apply = (v: ExchangePage) => void (id === loadId && (page = v));
      loadExchange(event, settings.lang, slug, apply).then(apply, fail);
    } else {
      const apply = (v: ExchangeOverview) => void (id === loadId && (overview = v));
      loadExchanges(event, settings.lang, apply).then(apply, fail);
    }
  }

  $effect(() => {
    // neu laden bei anderer Börse, Veranstaltung oder Sprache
    void [slug, event.id, settings.lang];
    untrack(() => {
      if (slug && (view.slug !== slug || !cameBack())) Object.assign(view, { slug, query: "", type: "", category: "" });
      load();
    });
  });

  const plain = (html: string) => html.replace(/<[^>]+>/g, " ");
  const words = $derived(view.query.trim().toLowerCase().split(/\s+/).filter(Boolean));
  function matches(e: ExchangeEntry): boolean {
    if (view.type && e.type !== view.type) return false;
    if (view.category && e.category !== view.category) return false;
    if (!words.length) return true;
    const hay = `${e.title} ${e.type} ${e.category} ${e.owner.name} ${plain(e.html)}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  }
  const unique = (list: string[]) => [...new Set(list.filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const types = $derived(unique((page?.entries ?? []).map((e) => e.type)));
  const categories = $derived(unique((page?.entries ?? []).map((e) => e.category)));
  const shown = $derived((page?.entries ?? []).filter(matches));

  const title = $derived(slug ? (page?.title ?? "") || t({ de: "Tauschbörse", en: "Exchange" }) : t({ de: "Tauschbörsen", en: "Exchanges" }));
  const when = (iso: string) => `${dayLabel(Date.parse(iso), TZ)} ${time(Date.parse(iso), TZ)}`;
</script>

<PageHeader {title} menu={hubActions(event, url, title)} />

{#snippet entry(e: ExchangeEntry)}
  <li class="card" class:inactive={e.inactive}>
    <h3>{e.title}</h3>
    <ul class="tags">
      {#if e.type}<li class="tag type">{e.type}</li>{/if}
      {#if e.category}<li class="tag">{e.category}</li>{/if}
      {#if e.owner.name}
        <li class="owner">
          <Icon name="person-fill" label={t({ de: "Von", en: "By" })} />
          {#if e.owner.route}<a href={href(e.owner.route[0], ...e.owner.route.slice(1))}>{e.owner.name}</a>{:else}{e.owner.name}{/if}
        </li>
      {/if}
    </ul>
    {#if e.html}<HubContent html={e.html} />{/if}
    <div class="foot small muted">
      <span>
        {#if e.created}<time datetime={e.created}>{when(e.created)}</time>{/if}
        {#if e.until}{t({ de: "bis", en: "until" })} <time datetime={e.until}>{when(e.until)}</time>{/if}
      </span>
      {#if e.report}
        <button aria-label={t({ de: `„${e.title}“ melden`, en: `Report “${e.title}”` })} onclick={() => openExternal(e.report)}>
          <Icon name="exclamation-diamond" />
          {t({ de: "Melden", en: "Report" })}
        </button>
      {/if}
    </div>
  </li>
{/snippet}

{#if error}
  <div class="stack" role="alert">
    <p>
      {hidden
        ? t({ de: "Diese Seite ist nur für angemeldete Personen sichtbar. Die App kann sie deshalb nicht selbst anzeigen.", en: "This page is only visible to logged-in people, so the app cannot show it itself." })
        : t({ de: "Die Seite konnte nicht geladen werden.", en: "The page could not be loaded." })}
      {#if !hidden}<span class="muted">{error}</span>{/if}
    </p>
    <div class="row">
      {#if !hidden}<Button variant="ghost" icon="arrow-clockwise" onclick={load}>{t({ de: "Nochmal", en: "Retry" })}</Button>{/if}
      <Button variant="ghost" icon="box-arrow-up-right" onclick={() => openExternal(url)}>{t({ de: "Im Hub öffnen", en: "Open in Hub" })}</Button>
    </div>
  </div>
{:else if slug ? !page : !overview}
  <div class="center"><Spinner label={t({ de: "Lädt …", en: "Loading …" })} /></div>
{:else if overview}
  <div class="stack">
    {#if overview.intro}<div class="card"><HubContent html={overview.intro} /></div>{/if}
    {#if overview.exchanges.length}
      <ul class="list">
        {#each overview.exchanges as x (x.slug)}
          <li>
            <a class="card" href={href("exchanges", x.slug)}>
              <strong>{x.title}</strong>
              {#if x.description}<span class="muted">{x.description}</span>{/if}
            </a>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="muted">{t({ de: "Zur Zeit sind keine Tauschbörsen verfügbar.", en: "No exchanges are available at this time." })}</p>
    {/if}
  </div>
{:else if page?.html}
  <div class="card"><HubContent html={page.html} /></div>
{:else if page}
  <div class="stack">
    {#if page.entries.length}
      <SearchField bind:value={view.query} placeholder={t({ de: "Einträge suchen", en: "Search entries" })} />
      {#if types.length > 1}
        <div class="row" role="group" aria-label={t({ de: "Art", en: "Kind" })}>
          {#each types as k (k)}
            <button class="chip" aria-pressed={view.type === k} onclick={() => (view.type = view.type === k ? "" : k)}>{k}</button>
          {/each}
        </div>
      {/if}
      {#if categories.length > 1}
        <select aria-label={t({ de: "Kategorie", en: "Category" })} bind:value={view.category}>
          <option value="">{t({ de: "Alle Kategorien", en: "All categories" })}</option>
          {#each categories as c (c)}<option value={c}>{c}</option>{/each}
        </select>
      {/if}
    {/if}
    <p class="muted small" role="status">{shown.length} / {page.entries.length}</p>
    {#if shown.some((e) => !e.inactive)}
      <ul class="list">{#each shown.filter((e) => !e.inactive) as e (e.id)}{@render entry(e)}{/each}</ul>
    {:else}
      <p class="muted">{t({ de: "Keine Einträge gefunden.", en: "No entries found." })}</p>
    {/if}
    {#if page.more}
      <p class="muted small">{t({ de: "Es gibt noch mehr Einträge – die ältesten stehen nur im Hub.", en: "There are more entries – the oldest are only in the Hub." })}</p>
    {/if}
    {#if shown.some((e) => e.inactive)}
      <h2 class="headline">{t({ de: "Inaktive Einträge", en: "Inactive entries" })}</h2>
      <ul class="list">{#each shown.filter((e) => e.inactive) as e (e.id)}{@render entry(e)}{/each}</ul>
    {/if}
  </div>
{/if}

<style>
  p,
  h2,
  h3 {
    margin: 0;
  }
  h3 {
    font-family: var(--font-body);
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--c-text-strong);
    overflow-wrap: anywhere;
  }
  .center {
    display: flex;
    justify-content: center;
    padding: var(--space-5) 0;
  }
  .card {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
    padding: var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    color: var(--c-text);
    text-decoration: none;
  }
  .inactive {
    opacity: 0.7;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .tag {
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
  .owner a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
  }
  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .foot button {
    flex: none;
    min-height: 2.75rem;
    padding: 0;
    background: none;
    border: 0;
    color: inherit;
    cursor: pointer;
  }
  select {
    width: 100%;
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
</style>
