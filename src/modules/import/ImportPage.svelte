<!--
  Favoriten importieren (#/import): Vorschau, Auswahl, erst nach Bestätigung in den Hub.
  Es wird nur hinzugefügt, nie entfernt.
-->
<script lang="ts">
  import { onDestroy, onMount, untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { navigate } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { matchFavorites, parseFavorites, type ImportMatch } from "$lib/schedule/import";
  import { addFavorites, favorites, loadFavorites, loadSchedule, scheduleState } from "$lib/schedule/sync.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import { dayLabel, time } from "../schedule/format";
  import FilePicker from "./FilePicker.svelte";
  import { clearSource, source, takeShared } from "./source.svelte";

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();

  const eventId = $derived(getEvent(settings.eventId).id);
  const sched = $derived(scheduleState.eventId === eventId ? scheduleState.schedule : null);
  const tz = $derived(sched?.timeZone ?? "Europe/Berlin");

  $effect(() => {
    const id = eventId;
    untrack(() => {
      void loadSchedule(id);
      void loadFavorites(id);
    });
  });
  onMount(() => {
    const onShared = () => void takeShared();
    onShared();
    // Seite war schon offen, als etwas geteilt wurde (MainActivity.kt)
    window.addEventListener("hub-companion-import", onShared);
    return () => window.removeEventListener("hub-companion-import", onShared);
  });
  onDestroy(clearSource);

  const entries = $derived(source.text === null ? null : parseFavorites(source.text));
  const preview = $derived(entries?.length && sched ? matchFavorites(entries, sched.sessions, new Set(favorites.ids)) : null);

  /** Abgewählte Einträge */
  let skipped = $state.raw<ReadonlySet<string>>(new Set());
  let result = $state<{ added: number; refused: number; error: string } | null>(null);
  let busy = $state(false);
  $effect(() => {
    // anderer Inhalt → von vorn
    void source.text;
    skipped = new Set();
    result = null;
  });
  const chosen = $derived(preview?.fresh.filter((m) => !skipped.has(m.session.guid)) ?? []);

  function toggle(guid: string) {
    const next = new Set(skipped);
    if (!next.delete(guid)) next.add(guid);
    skipped = next;
  }

  async function run() {
    busy = true;
    try {
      const r = await addFavorites(chosen.map((m) => m.session.guid));
      result = r;
    } finally {
      busy = false;
    }
  }
</script>

{#snippet row(m: ImportMatch)}
  <span class="title">{m.session.title}</span>
  <span class="small muted">
    {dayLabel(m.session.startMs, tz)}
    {time(m.session.startMs, tz)} · {m.session.room || m.session.location || t({ de: "ohne Raum", en: "no room" })}
    {#if m.byTitle}· {t({ de: "über den Titel erkannt", en: "matched by title" })}{/if}
  </span>
{/snippet}

<PageHeader title={t({ de: "Favoriten importieren", en: "Import favourites" })} />

<div class="stack">
  {#if result}
    <div class="stack" role="status">
      {#if result.added}
      <p class="done">
        <Icon name="check-circle-fill" />
        {result.added === 1
          ? t({ de: "1 Favorit übernommen.", en: "1 favourite imported." })
          : t({ de: `${result.added} Favoriten übernommen.`, en: `${result.added} favourites imported.` })}
      </p>
      {/if}
      {#if result.refused}
        <p>
          {result.refused === 1
            ? t({ de: "1 Eintrag kennt der Hub nicht, er wurde nicht übernommen.", en: "1 entry is unknown to the Hub and was not imported." })
            : t({ de: `${result.refused} Einträge kennt der Hub nicht, sie wurden nicht übernommen.`, en: `${result.refused} entries are unknown to the Hub and were not imported.` })}
        </p>
      {/if}
      {#if result.error}
        <p class="error">
          {t({
            de: `Noch nicht alles ist im Hub angekommen (${result.error.replace(/\.$/, "")}). Die App versucht es beim nächsten Abgleich weiter.`,
            en: `Not everything has reached the Hub yet (${result.error.replace(/\.$/, "")}). The app keeps trying on the next sync.`,
          })}
        </p>
      {/if}
      <div class="row">
        <Button icon="stars" onclick={() => navigate("schedule", "my")}>{t({ de: "Mein Fahrplan", en: "My Schedule" })}</Button>
        <Button variant="ghost" onclick={clearSource}>{t({ de: "Weitere importieren", en: "Import more" })}</Button>
      </div>
    </div>
  {:else if source.failed || (entries && !entries.length)}
    <p role="alert">
      {source.failed
        ? t({ de: "Die Datei ließ sich nicht lesen oder ist zu groß.", en: "The file could not be read or is too large." })
        : t({ de: "Darin stecken keine Favoriten, die die App erkennt.", en: "No favourites the app recognises were found in there." })}
    </p>
    <div><FilePicker /></div>
  {:else if entries && !sched}
    {#if scheduleState.loading}
      <Spinner label={t({ de: "Fahrplan wird geladen …", en: "Loading schedule …" })} />
    {:else}
      <p role="alert">{t({ de: "Ohne Fahrplan lassen sich die Favoriten nicht zuordnen.", en: "Favourites cannot be matched without the schedule." })}</p>
      <div><Button icon="arrow-clockwise" onclick={() => loadSchedule(eventId, true)}>{t({ de: "Fahrplan laden", en: "Load schedule" })}</Button></div>
    {/if}
  {:else if preview}
    <ul class="summary" aria-label={t({ de: "Erkannt", en: "Recognised" })}>
      <li><strong>{preview.fresh.length}</strong> {t({ de: "neu", en: "new" })}</li>
      <li><strong>{preview.known.length}</strong> {t({ de: "schon Favorit", en: "already favourites" })}</li>
      <li><strong>{preview.missing.length}</strong> {t({ de: "nicht gefunden", en: "not found" })}</li>
    </ul>

    {#if preview.fresh.length}
      <fieldset disabled={busy}>
        <legend>{t({ de: "In den Hub übernehmen", en: "Add to the Hub" })}</legend>
        <ul class="list">
          {#each preview.fresh as m (m.session.guid)}
            <li>
              <label class="item">
                <input type="checkbox" checked={!skipped.has(m.session.guid)} onchange={() => toggle(m.session.guid)} />
                <span class="text">{@render row(m)}</span>
              </label>
            </li>
          {/each}
        </ul>
      </fieldset>
    {:else}
      <p>{t({ de: "Nichts Neues zum Übernehmen.", en: "Nothing new to import." })}</p>
    {/if}

    {#if preview.missing.length}
      <details>
        <summary>{t({ de: "Nicht gefunden", en: "Not found" })} ({preview.missing.length})</summary>
        <p class="small muted">
          {t({
            de: `Diese Einträge stehen nicht im Fahrplan von ${getEvent(settings.eventId).name}.`,
            en: `These entries are not in the ${getEvent(settings.eventId).name} schedule.`,
          })}
        </p>
        <ul>
          {#each preview.missing as e}<li>{e.title || e.url || e.id}</li>{/each}
        </ul>
      </details>
    {/if}

    <div class="bar">
      {#if busy}
        <Spinner
          label={favorites.queued
            ? t({ de: `Wird übertragen, noch ${favorites.queued} …`, en: `Transferring, ${favorites.queued} left …` })
            : t({ de: "Wird übertragen …", en: "Transferring …" })}
        />
      {:else}
        <Button variant="ghost" onclick={clearSource}>{t({ de: "Abbrechen", en: "Cancel" })}</Button>
        {#if preview.fresh.length}
          <Button icon="star-fill" disabled={!chosen.length} onclick={run}>{t({ de: `Übernehmen (${chosen.length})`, en: `Import (${chosen.length})` })}</Button>
        {/if}
      {/if}
    </div>
  {:else}
    <p>
      {t({
        de: "Übernimm Favoriten aus der App „EventFahrplan“ (40C3 Schedule). Du siehst erst eine Vorschau, deine vorhandenen Favoriten bleiben erhalten.",
        en: "Bring in favourites from the “EventFahrplan” app (40C3 Schedule). You get a preview first, and your existing favourites stay.",
      })}
    </p>
    <section class="stack card">
      <h2>{t({ de: "Direkt teilen", en: "Share directly" })}</h2>
      <ol>
        <li>{t({ de: "In EventFahrplan die Favoriten öffnen", en: "Open the favourites in EventFahrplan" })}</li>
        <li>{t({ de: "Teilen → „Als Text teilen“", en: "Share → “Share as text”" })}</li>
        <li>{t({ de: "„Hub Companion“ auswählen", en: "Pick “Hub Companion”" })}</li>
      </ol>
      <p class="small muted">
        {t({
          de: "„Als JSON teilen“ geht auch, bleibt bei vielen Favoriten aber manchmal ohne Wirkung.",
          en: "“Share as JSON” works too, but sometimes does nothing if you have many favourites.",
        })}
      </p>
    </section>
    <section class="stack card">
      <h2>{t({ de: "Aus einer Datei", en: "From a file" })}</h2>
      <p>{t({ de: "Gespeicherter Export aus EventFahrplan, als Text oder JSON.", en: "A saved EventFahrplan export, as text or JSON." })}</p>
      <div><FilePicker /></div>
    </section>
  {/if}
</div>

<style>
  p,
  h2 {
    margin: 0;
  }
  ol {
    margin: 0;
    padding-left: 1.4rem;
  }
  .card {
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    padding: var(--space-3);
  }
  .done {
    color: var(--c-added);
    font-weight: 700;
  }
  .error {
    color: var(--c-danger);
  }
  .summary {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .summary strong {
    color: var(--c-primary);
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }
  legend {
    padding: 0 0 var(--space-2);
    font-weight: 700;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }
  .item {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  .item input {
    flex: none;
    width: 1.4rem;
    height: 1.4rem;
    margin: 0.1rem 0 0;
    accent-color: var(--c-primary);
  }
  .text {
    min-width: 0;
    display: grid;
    gap: 2px;
    overflow-wrap: anywhere;
  }
  .title {
    font-weight: 700;
    color: var(--c-text-strong);
  }
  summary {
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    cursor: pointer;
    color: var(--c-link);
  }
  details li {
    overflow-wrap: anywhere;
  }
  /* Knöpfe bleiben bei langen Listen erreichbar */
  .bar {
    position: sticky;
    bottom: 0;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: var(--space-2) 0 calc(var(--space-2) + env(safe-area-inset-bottom));
    background: var(--c-bg);
    border-top: 1px solid var(--c-border);
  }
</style>
