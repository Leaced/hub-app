<!--
  Wiki des Hubs, nativ lesbar (siehe $lib/hub/pages.ts). Routen:
    #/wiki                      Startseite des Wikis (wiki/start)
    #/wiki/p/<seite>            Seite, #/wiki/p/<namensraum>/<seite>
    #/wiki/list                 alle öffentlichen Seiten, #/wiki/list/<namensraum>
  Bearbeiten, Verlauf und nicht öffentliche Seiten führen in den Hub (dort angemeldet).
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { loadWikiIndex, loadWikiPage, wikiUrl, type WikiIndexGroup, type WikiPage } from "$lib/hub/pages";
  import { openHubPage } from "$lib/hub/web";
  import Button from "$lib/ui/Button.svelte";
  import HubContent from "$lib/ui/HubContent.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";

  let { params }: { params: string[] } = $props();

  const START = ["start"];
  const event = $derived(getEvent(settings.eventId));
  const mode = $derived(params[0] === "list" ? "list" : "page");
  const path = $derived(mode === "page" && params[0] === "p" && params.length > 1 ? params.slice(1) : START);
  const isStart = $derived(path.join("/") === "start");
  const listNamespace = $derived(mode === "list" ? (params[1] ?? "") : "");

  // --- Seite ---
  let page = $state<WikiPage | null>(null);
  let error = $state("");
  let loadId = 0;

  function load() {
    const id = ++loadId;
    const ev = event;
    const lang = settings.lang;
    const p = path;
    page = null;
    error = "";
    const apply = (v: WikiPage) => {
      if (id === loadId) page = v;
    };
    loadWikiPage(ev, lang, p, apply)
      .then(apply)
      .catch((e) => {
        if (id === loadId) error = e instanceof Error ? e.message : String(e);
      });
  }

  // --- Seitenliste ---
  let index = $state<WikiIndexGroup[] | null>(null);
  let query = $state("");

  function loadIndex() {
    const id = ++loadId;
    index = null;
    error = "";
    const apply = (v: WikiIndexGroup[]) => {
      if (id === loadId) index = v;
    };
    loadWikiIndex(event, settings.lang, apply)
      .then(apply)
      .catch((e) => {
        if (id === loadId) error = e instanceof Error ? e.message : String(e);
      });
  }

  $effect(() => {
    // neu laden bei anderer Seite, Veranstaltung oder Sprache
    void [mode, path.join("/"), event.id, settings.lang];
    untrack(() => (mode === "list" ? loadIndex() : load()));
  });

  const shown = $derived.by(() => {
    const q = query.trim().toLowerCase();
    return (index ?? [])
      .filter((g) => !listNamespace || g.namespace === listNamespace)
      .map((g) => ({ ...g, pages: q ? g.pages.filter((p) => `${p.title} ${p.path.join("/")}`.toLowerCase().includes(q)) : g.pages }))
      .filter((g) => g.pages.length);
  });

  const title = $derived(
    mode === "list" ? t({ de: "Wiki-Seiten", en: "Wiki pages" }) : isStart ? "Wiki" : page?.status === "ok" ? page.title : path[path.length - 1],
  );
  /** Adresse der gezeigten Seite – sie kann in der anderen Sprache liegen (siehe fetchWikiPage) */
  const open = (sub?: "edit" | "history") => {
    const lang = page?.url.startsWith(`${event.hubBase}/${settings.lang === "de" ? "en" : "de"}/`) ? (settings.lang === "de" ? "en" : "de") : settings.lang;
    openHubPage(wikiUrl(event, lang, path, sub));
  };
</script>

<PageHeader {title} back={mode === "list" || !isStart ? href("wiki") : undefined}>
  {#snippet actions()}
    {#if mode === "page"}
      <a class="icon-link" href={href("wiki", "list")} aria-label={t({ de: "Alle Wiki-Seiten", en: "All wiki pages" })}><Icon name="list-ul" /></a>
    {/if}
  {/snippet}
</PageHeader>

{#if mode === "list"}
  <div class="stack">
    <SearchField bind:value={query} placeholder={t({ de: "Seiten suchen", en: "Search pages" })} />
    <div aria-live="polite" class="stack">
      {#if error}
        <p role="alert">{t({ de: "Die Seitenliste konnte nicht geladen werden.", en: "The page list could not be loaded." })} <span class="muted">{error}</span></p>
        <div><Button variant="ghost" icon="arrow-clockwise" onclick={loadIndex}>{t({ de: "Nochmal", en: "Retry" })}</Button></div>
      {:else if !index}
        <div class="center"><Spinner label={t({ de: "Lädt …", en: "Loading …" })} /></div>
      {:else}
        {#each shown as group (group.namespace)}
          <section class="stack" aria-labelledby="wiki-ns-{group.namespace || 'general'}">
            <h2 id="wiki-ns-{group.namespace || 'general'}">{group.namespace || t({ de: "Allgemeine Seiten", en: "General pages" })}</h2>
            <ul class="pages">
              {#each group.pages as p (p.path.join("/"))}
                <li><a href={href("wiki", "p", ...p.path)}>{p.title}</a></li>
              {/each}
            </ul>
          </section>
        {:else}
          <p class="muted">{t({ de: "Keine Seiten gefunden.", en: "No pages found." })}</p>
        {/each}
        <p class="small muted">
          {t({
            de: "Hier stehen die öffentlichen Seiten. Seiten nur für Angemeldete findest du im Hub.",
            en: "These are the public pages. Pages for logged-in people only are in the Hub.",
          })}
        </p>
      {/if}
    </div>
  </div>
{:else if error}
  <div class="stack" role="alert">
    <p>{t({ de: "Die Seite konnte nicht geladen werden.", en: "The page could not be loaded." })} <span class="muted">{error}</span></p>
    <div class="row">
      <Button variant="ghost" icon="arrow-clockwise" onclick={load}>{t({ de: "Nochmal", en: "Retry" })}</Button>
      <Button variant="ghost" icon="box-arrow-up-right" onclick={() => open()}>{t({ de: "Im Hub öffnen", en: "Open in Hub" })}</Button>
    </div>
  </div>
{:else if !page}
  <div class="center"><Spinner label={t({ de: "Lädt …", en: "Loading …" })} /></div>
{:else if page.status === "ok"}
  <article class="stack">
    <div class="card"><HubContent html={page.html} /></div>
    <div class="row tools">
      <Button variant="ghost" icon="pencil" onclick={() => open("edit")}>{t({ de: "Bearbeiten", en: "Edit" })}</Button>
      <Button variant="ghost" icon="clock-history" onclick={() => open("history")}>{t({ de: "Verlauf", en: "History" })}</Button>
    </div>
  </article>
{:else}
  <div class="stack">
    <p>
      {page.status === "private"
        ? t({
            de: "Diese Seite ist nur für angemeldete Personen sichtbar. Die App kann sie deshalb nicht selbst anzeigen.",
            en: "This page is only visible to logged-in people, so the app cannot show it itself.",
          })
        : t({ de: "Diese Seite existiert nicht.", en: "This page does not exist." })}
    </p>
    <div class="row">
      <Button icon="box-arrow-up-right" onclick={() => open()}>{t({ de: "Im Hub öffnen", en: "Open in Hub" })}</Button>
      {#if page.status === "missing"}
        <Button variant="ghost" icon="pencil" onclick={() => open("edit")}>{t({ de: "Seite anlegen", en: "Create Page" })}</Button>
      {/if}
    </div>
  </div>
{/if}

<style>
  h2,
  p {
    margin: 0;
  }
  h2 {
    font-size: var(--fs-h2);
    color: var(--c-category);
  }
  .center {
    display: flex;
    justify-content: center;
    padding: var(--space-5) 0;
  }
  .icon-link {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    font-size: 1.3rem;
    color: var(--c-text);
  }
  /* wie .hub-card */
  .card {
    padding: var(--space-3);
    background: var(--c-surface);
    border-radius: var(--radius-lg);
  }
  .pages {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-1);
  }
  .pages a {
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    padding: var(--space-1) var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    color: var(--c-text-strong);
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .tools {
    margin-top: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--c-border);
  }
</style>
