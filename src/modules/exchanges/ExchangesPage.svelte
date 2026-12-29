<!--
  Tauschbörsen des Hubs, nur lesend (siehe $lib/hub/exchanges.ts). Routen:
    #/exchanges                    alle Börsen
    #/exchanges/<slug>             Einträge einer Börse (ExchangeList)
    #/exchanges/<slug>/<nummer>    ein Eintrag (ExchangeEntryPage)
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { errorText } from "$lib/core/errors";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { cameBack } from "$lib/core/scroll";
  import { settings } from "$lib/core/settings.svelte";
  import { loadExchange, loadExchanges, PrivateError, type ExchangeOverview, type ExchangePage } from "$lib/hub/exchanges";
  import { hubLinks } from "$lib/hub/links";
  import { openExternal } from "$lib/hub/web";
  import { hubActions } from "$lib/ui/actions";
  import Button from "$lib/ui/Button.svelte";
  import HubContent from "$lib/ui/HubContent.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import { emptyExchangeFilter } from "$lib/hub/exchange-filter";
  import ExchangeEntryPage from "./ExchangeEntryPage.svelte";
  import ExchangeList from "./ExchangeList.svelte";
  import { view } from "./view.svelte";

  let { params }: { params: string[] } = $props();
  const slug = $derived(params[0] ?? "");
  const entryId = $derived(params[1] ?? "");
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
    if (entryId) return; // die Seite eines Eintrags lädt selbst
    untrack(() => {
      if (slug && !view.preset && (view.slug !== slug || !cameBack())) Object.assign(view, { slug, filter: emptyExchangeFilter() });
      view.preset = false;
      load();
    });
  });

  const title = $derived(slug ? (page?.title ?? "") || t({ de: "Tauschbörse", en: "Exchange" }) : t({ de: "Tauschbörsen", en: "Exchanges" }));
</script>

{#if entryId}
  <ExchangeEntryPage {slug} id={entryId} />
{:else}
  <PageHeader {title} menu={hubActions(event, url, title)} />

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
    <ExchangeList {slug} {page} />
  {/if}
{/if}

<style>
  p {
    margin: 0;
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
</style>
