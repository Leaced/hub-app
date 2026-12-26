<!--
  Veranstaltungen verwalten: eingebaute/nachgeladene ansehen, eigene Hubs hinzufügen
  (Adresse eingeben) oder nach bekannten Adressmustern suchen lassen.
-->
<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { addCustomEvent, custom, isCustomEvent, removeCustomEvent } from "$lib/config/custom.svelte";
  import { deriveFromUrl, probe, scanForEvents } from "$lib/config/discover";
  import { AUTO_EVENT, getEvents, type EventConfig } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { loggedIn, settings, updateSettings } from "$lib/core/settings.svelte";
  import Button from "$lib/ui/Button.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";

  let url = $state("");
  let busy = $state(false);
  let message = $state<{ ok: boolean; text: string } | null>(null);
  let scanning = $state(false);
  let found = $state<EventConfig[] | null>(null);

  const year = (e: EventConfig) => e.start.slice(0, 4);

  function known(ev: EventConfig): EventConfig | undefined {
    return getEvents().find((e) => e.id === ev.id || e.hubBase === ev.hubBase);
  }

  async function add(ev: EventConfig): Promise<boolean> {
    const existing = known(ev);
    if (existing) {
      message = { ok: false, text: t({ de: `${existing.name} ist schon vorhanden.`, en: `${existing.name} already exists.` }) };
      return false;
    }
    await addCustomEvent(ev);
    found = found?.filter((f) => f.hubBase !== ev.hubBase) ?? null;
    message = { ok: true, text: t({ de: `${ev.name} hinzugefügt.`, en: `${ev.name} added.` }) };
    return true;
  }

  async function addByUrl(e: SubmitEvent) {
    e.preventDefault();
    message = null;
    const c = deriveFromUrl(url);
    if (!c) {
      message = {
        ok: false,
        text: t({
          de: "Bitte eine https-Adresse eines Hubs unter ccc.de eingeben, z. B. https://events.ccc.de/congress/2025/hub",
          en: "Please enter an https address of a Hub on ccc.de, e.g. https://events.ccc.de/congress/2025/hub",
        }),
      };
      return;
    }
    busy = true;
    try {
      if (await add(await probe(c))) url = "";
    } catch (err) {
      message = {
        ok: false,
        text: t({
          de: `Unter ${c.apiBase} antwortet keine Hub-API (${err instanceof Error ? err.message : String(err)}).`,
          en: `No Hub API answers at ${c.apiBase} (${err instanceof Error ? err.message : String(err)}).`,
        }),
      };
    } finally {
      busy = false;
    }
  }

  async function scan() {
    scanning = true;
    message = null;
    try {
      found = await scanForEvents(getEvents());
    } finally {
      scanning = false;
    }
  }

  async function remove(ev: EventConfig) {
    if (settings.eventId === ev.id) await updateSettings({ eventId: AUTO_EVENT });
    await removeCustomEvent(ev.id);
  }
</script>

<PageHeader title={t({ de: "Veranstaltungen", en: "Events" })} back={href(loggedIn() ? "settings" : "login")} />

<div class="stack">
  <p class="muted">
    {t({
      de: "Jede Veranstaltung hat ihren eigenen Hub. Eine zentrale Liste aller Hubs gibt es nicht – neue Congresse kommen per Konfiguration, andere (z. B. Easterhegg, Camp) kannst du hier selbst hinzufügen.",
      en: "Every event has its own Hub. There is no central list of all Hubs – new Congresses arrive via configuration, others (e.g. Easterhegg, Camp) can be added here.",
    })}
  </p>

  <section class="card stack" aria-labelledby="ev-list">
    <h2 id="ev-list">{t({ de: "Bekannte Veranstaltungen", en: "Known events" })}</h2>
    <ul class="list">
      {#each getEvents() as ev (ev.id)}
        <li class="row">
          <span class="grow">
            <strong>{ev.name}</strong>{ev.motto ? ` – ${ev.motto}` : ""}
            <span class="small muted block">{year(ev)} · {new URL(ev.hubBase).host}{new URL(ev.hubBase).pathname}</span>
          </span>
          {#if settings.eventId === ev.id}
            <span class="small current">{t({ de: "gewählt", en: "selected" })}</span>
          {:else}
            <Button variant="ghost" onclick={() => updateSettings({ eventId: ev.id })}>{t({ de: "Wählen", en: "Select" })}</Button>
          {/if}
          {#if isCustomEvent(ev.id)}
            <Button variant="ghost" icon="trash" onclick={() => remove(ev)}>
              <span class="sr-only">{t({ de: `${ev.name} entfernen`, en: `Remove ${ev.name}` })}</span>
            </Button>
          {/if}
        </li>
      {/each}
    </ul>
  </section>

  <section class="card stack" aria-labelledby="ev-add">
    <h2 id="ev-add">{t({ de: "Hub hinzufügen", en: "Add a Hub" })}</h2>
    <form class="stack" onsubmit={addByUrl}>
      <label class="field">
        <span>{t({ de: "Adresse des Hubs", en: "Hub address" })}</span>
        <input class="input" type="url" inputmode="url" autocomplete="off" bind:value={url} placeholder="https://events.ccc.de/…/hub" />
      </label>
      <div><Button type="submit" icon="plus-circle" disabled={busy}>{t({ de: "Prüfen & hinzufügen", en: "Check & add" })}</Button></div>
    </form>
    <p class="small muted">
      {t({
        de: "Die API-Adresse wird abgeleitet (…/hub → api.…) und über /conference/ geprüft. Nur Adressen unter ccc.de.",
        en: "The API address is derived (…/hub → api.…) and checked via /conference/. Only addresses on ccc.de.",
      })}
    </p>
  </section>

  <section class="card stack" aria-labelledby="ev-scan">
    <h2 id="ev-scan">{t({ de: "Automatisch suchen", en: "Search automatically" })}</h2>
    <p class="small muted">
      {t({
        de: "Fragt die üblichen Adressen ab (congress, camp, easterhegg – Vorjahr bis nächstes Jahr).",
        en: "Checks the usual addresses (congress, camp, easterhegg – last year to next year).",
      })}
    </p>
    <div><Button variant="ghost" icon="search" disabled={scanning} onclick={scan}>{t({ de: "Suchen", en: "Search" })}</Button></div>
    <div aria-live="polite">
      {#if scanning}
        <Spinner label={t({ de: "Suche läuft …", en: "Searching …" })} />
      {:else if found && !found.length}
        <p class="small">{t({ de: "Keine weiteren Hubs gefunden.", en: "No further Hubs found." })}</p>
      {:else if found}
        <ul class="list">
          {#each found as ev (ev.hubBase)}
            <li class="row">
              <span class="grow"><strong>{ev.name}</strong> <span class="small muted block">{year(ev)} · {ev.hubBase}</span></span>
              <Button variant="ghost" icon="plus-circle" onclick={() => add(ev)}>{t({ de: "Hinzufügen", en: "Add" })}</Button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </section>

  <div aria-live="polite">
    {#if message}<p class={message.ok ? "ok" : "err"}>{message.text}</p>{/if}
  </div>
  {#if custom.events.length}
    <p class="small muted">{t({ de: "Selbst hinzugefügte Hubs nutzen das allgemeine Hub-Design.", en: "Hubs you add use the general Hub theme." })}</p>
  {/if}
</div>

<style>
  .card {
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    padding: var(--space-3);
  }
  h2,
  p {
    margin: 0;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }
  .list li {
    flex-wrap: nowrap;
    align-items: center;
  }
  .block {
    display: block;
    overflow-wrap: anywhere;
  }
  .current {
    color: var(--c-primary);
    padding: 0 var(--space-2);
  }
  .field {
    display: grid;
    gap: var(--space-1);
  }
  .input {
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    background: var(--c-bg);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  .ok {
    color: var(--c-success);
  }
  .err {
    color: var(--c-danger);
  }
</style>
