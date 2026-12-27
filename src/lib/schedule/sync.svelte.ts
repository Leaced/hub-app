/**
 * Fahrplan offline: zuerst aus dem Speicher anzeigen, dann im Hintergrund aktualisieren
 * (höchstens alle 15 Minuten, mit ETag – unverändert = kaum Datenverkehr). Von Hand aktualisieren
 * muss niemand: Das passiert beim Öffnen, beim Zurückkehren und laufend (notify/manager.ts).
 *
 * Der angezeigte Fahrplan = schedule.json + Events aus der Hub-API (/events/),
 * damit auch Self-organized Sessions und Events ohne Raum enthalten sind (merge.ts).
 */
import { untrack } from "svelte";
import { ApiError } from "$lib/api/client";
import { listFavoriteEventIds, listHubEvents, setHubFavorite } from "$lib/api/hub";
import { errorText, isNetworkError } from "$lib/core/errors";
import { t } from "$lib/core/i18n";
import { httpRead, readText } from "$lib/core/net";
import type { HubEvent } from "$lib/api/types";
import { pickTranslated } from "$lib/core/i18n";
import { settings } from "$lib/core/settings.svelte";
import { hubMeta } from "$lib/hub/meta.svelte";
import { mergeSchedule, type MergeContext } from "./merge";
import { getEvent, type EventConfig } from "$lib/config/events";
import { currentToken } from "$lib/core/settings.svelte";
import { idbDelete, idbGet, idbSet } from "$lib/storage/idb";
import { parseSchedule } from "./parse";
import type { Schedule, Session } from "./types";

const MAX_AGE_MS = 15 * 60 * 1000;
/** Der Hub baut schedule.json bei Änderungen neu; die ersten Daten können deshalb dauern */
const TIMEOUT_MS = 45_000;

/** Erhöhen, wenn parse.ts neue Felder liest – sonst bliebe bei unverändertem Fahrplan (304) der alte Stand. */
const FORMAT = 4;

interface Stored {
  format?: number;
  schedule: Schedule;
  etag: string | null;
  fetchedAt: number;
  url: string;
}

/**
 * Die großen Daten (tausende Einträge) sind `$state.raw`: Sie werden immer als Ganzes ersetzt,
 * nie im Inneren geändert. Ohne tiefe Reaktivität entfällt ein Proxy je Objekt – das macht
 * Filtern und Suchen im Fahrplan deutlich leichter.
 */
class ScheduleState {
  eventId = $state("");
  /** zusammengeführter Fahrplan (schedule.json + Hub-Events) */
  schedule = $state.raw<Schedule | null>(null);
  /** nur schedule.json */
  json = $state.raw<Schedule | null>(null);
  hubEvents = $state.raw<HubEvent[]>([]);
  fetchedAt = $state<number | null>(null);
  loading = $state(false);
  error = $state("");
}
export const scheduleState = new ScheduleState();

function mergeContext(): MergeContext {
  const ev = getEvent(scheduleState.eventId);
  return {
    rooms: hubMeta.eventId === ev.id ? hubMeta.rooms : [],
    tracks: hubMeta.eventId === ev.id ? hubMeta.tracks : [],
    hubUi: `${ev.hubBase}/${settings.lang}`,
    pick: (t) => pickTranslated(t),
    fallback: { title: ev.name, acronym: ev.id, start: ev.start, end: ev.end, timeZone: "Europe/Berlin" },
  };
}

/** Setzt den angezeigten Fahrplan aus schedule.json + Hub-Events neu zusammen. */
function rebuild(): void {
  scheduleState.schedule = mergeSchedule(scheduleState.json, scheduleState.hubEvents, mergeContext());
}

/** Zwei Stände des ganzen Fahrplans, dazu Einträge, die es vorher ohne Zeit gab */
export interface ScheduleDiff {
  before: Session[];
  after: Session[];
  unscheduled: ReadonlySet<string>;
}

/**
 * Für den Vergleich immer beide Quellen zusammenführen, auch wenn nur eine neu geladen ist: Die
 * API kennt neue Einträge früher als schedule.json. Einzeln verglichen wären sie zweimal „neu“.
 */
function compare(before: { json: Schedule | null; events: HubEvent[] }, after: { json: Schedule | null; events: HubEvent[] }): ScheduleDiff {
  const ctx = mergeContext();
  const sessions = (v: typeof before) => mergeSchedule(v.json, v.events, ctx)?.sessions ?? [];
  return {
    before: sessions(before),
    after: sessions(after),
    unscheduled: new Set(before.events.filter((e) => e && typeof e.schedule_start !== "string").map((e) => e.id)),
  };
}

/** Gibt der Zuhörer ein Versprechen zurück, wartet das Laden darauf. diff fehlt beim ersten Laden. */
type HubEventsListener = (eventId: string, schedule: Schedule, diff: ScheduleDiff | null) => unknown;
const hubListeners = new Set<HubEventsListener>();
/** Wird aufgerufen, wenn Hub-Events (neu) eingemischt wurden – für Änderungsmeldungen. */
export function onHubEventsUpdated(fn: HubEventsListener): () => void {
  hubListeners.add(fn);
  return () => hubListeners.delete(fn);
}

/** Laufende Hub-Abfrage: mehrere Aufrufer (Start, Fahrplanseite) teilen sich eine */
let eventsLoad: { eventId: string; force: boolean; done: Promise<void> } | null = null;

/**
 * Hub-Events laden und einmischen: gespeicherter Stand sofort, Netz wenn er zu alt
 * ist oder force. Fertig erst, wenn auch die neuen Daten da und verglichen sind.
 */
function loadHubEvents(eventId: string, force: boolean): Promise<void> {
  if (eventsLoad?.eventId === eventId && (eventsLoad.force || !force)) return eventsLoad.done;
  const entry = { eventId, force, done: fetchHubEvents(eventId, force) };
  eventsLoad = entry;
  void entry.done.finally(() => {
    if (eventsLoad === entry) eventsLoad = null;
  });
  return entry.done;
}

const eventsKey = (eventId: string) => `${eventId}:events`;
const readHubEvents = (eventId: string) => idbGet<{ at: number; value: HubEvent[] }>("cache", eventsKey(eventId)).catch(() => undefined);

async function applyHubEvents(eventId: string, events: HubEvent[]): Promise<void> {
  if (scheduleState.eventId !== eventId) return;
  const before = scheduleState.hubEvents;
  const json = scheduleState.json;
  scheduleState.hubEvents = events;
  rebuild();
  const diff = before.length && events.length ? compare({ json, events: before }, { json, events }) : null;
  const schedule = scheduleState.schedule;
  if (schedule) await Promise.allSettled([...hubListeners].map((fn) => fn(eventId, schedule, diff)));
}

/** Zuletzt geladene Hub-Events anzeigen – ohne sie gäbe es nichts zu vergleichen */
async function showStoredEvents(eventId: string): Promise<void> {
  if (scheduleState.hubEvents.length) return;
  const cached = await readHubEvents(eventId);
  if (cached?.value && scheduleState.eventId === eventId && !scheduleState.hubEvents.length) await applyHubEvents(eventId, cached.value);
}

async function fetchHubEvents(eventId: string, force: boolean): Promise<void> {
  const cached = await readHubEvents(eventId);
  if (!force && cached && Date.now() - cached.at < MAX_AGE_MS) return;
  try {
    const events = await listHubEvents();
    await idbSet("cache", eventsKey(eventId), { at: Date.now(), value: events }).catch(() => {});
    await applyHubEvents(eventId, events);
  } catch {
    /* offline: vorhandener Stand bleibt, sonst nur schedule.json */
  }
}

/** Nach dem Laden von Räumen/Tracks die Namen im Fahrplan aktualisieren. */
export function refreshMergedSchedule(): void {
  if (scheduleState.eventId) rebuild();
}

/** previous: vorheriger Stand derselben Quelle, null = keiner (dann gibt es nichts zu vergleichen) */
type ScheduleListener = (
  eventId: string,
  schedule: Schedule,
  meta: { etag: string | null; url: string },
  diff: ScheduleDiff | null,
) => unknown;
const scheduleListeners = new Set<ScheduleListener>();
/** Wird aufgerufen, wenn ein neuer Fahrplanstand aus dem Netz geladen wurde. */
export function onScheduleUpdated(fn: ScheduleListener): () => void {
  scheduleListeners.add(fn);
  return () => scheduleListeners.delete(fn);
}

/** Gespeicherter Fahrplan einer Veranstaltung (ohne Netz). */
export async function getStoredSchedule(eventId: string): Promise<Schedule | null> {
  const id = getEvent(eventId).id;
  if (scheduleState.eventId === id && scheduleState.schedule) return scheduleState.schedule;
  try {
    return (await idbGet<Stored>("schedules", id))?.schedule ?? null;
  } catch {
    return null;
  }
}

export function scheduleUrls(ev: EventConfig): string[] {
  const urls = [ev.scheduleUrl, `${ev.apiBase}/schedule.json`].filter(Boolean) as string[];
  return [...new Set(urls)];
}

let jsonLoad: { id: string; done: Promise<void> } | null = null;
/** Quelle von scheduleState.json (nur Stände derselben Quelle sind vergleichbar) */
let jsonUrl = "";

/**
 * Lädt den Fahrplan der Veranstaltung: Speicher sofort, Netz bei Bedarf. Fertig, wenn
 * schedule.json und Hub-Events aktuell und die Zuhörer (Änderungen merken) durch sind.
 */
export async function loadSchedule(eventId: string, force = false): Promise<void> {
  const ev = getEvent(eventId);
  if (scheduleState.eventId !== ev.id) {
    scheduleState.eventId = ev.id;
    scheduleState.schedule = null;
    scheduleState.json = null;
    scheduleState.hubEvents = [];
    scheduleState.fetchedAt = null;
    scheduleState.error = "";
  }
  let stored: Stored | undefined;
  try {
    stored = await idbGet<Stored>("schedules", ev.id);
    if (stored && stored.format !== FORMAT) {
      stored.etag = null;
      stored.fetchedAt = 0;
    }
  } catch {
    /* Speicher nicht verfügbar → nur online */
  }
  if (stored && scheduleState.eventId === ev.id && !scheduleState.json) {
    scheduleState.json = stored.schedule;
    jsonUrl = stored.url;
    scheduleState.fetchedAt = stored.fetchedAt;
    rebuild();
  }
  // Erst beide gespeicherten Stände, dann das Netz: Neues misst sich am ganzen bekannten Fahrplan
  await showStoredEvents(ev.id);
  const events = loadHubEvents(ev.id, force);

  const fresh = stored && Date.now() - stored.fetchedAt < MAX_AGE_MS;
  if (fresh && !force) return events;
  // Lädt schon (zweiter Aufrufer): auf dasselbe Ergebnis warten
  if (jsonLoad?.id !== ev.id) {
    const entry = { id: ev.id, done: loadJson(ev, stored) };
    jsonLoad = entry;
    void entry.done.finally(() => {
      if (jsonLoad === entry) jsonLoad = null;
    });
  }
  await Promise.all([jsonLoad.done, events]);
}

async function loadJson(ev: EventConfig, stored: Stored | undefined): Promise<void> {
  scheduleState.loading = true;
  scheduleState.error = "";
  try {
    let lastError = "";
    for (const url of scheduleUrls(ev)) {
      try {
        const headers: Record<string, string> = { Accept: "application/json" };
        if (stored?.etag && stored.url === url) headers["If-None-Match"] = stored.etag;
        // Antwort innerhalb der Zeitgrenze auch lesen und auswerten (große Datei, langsames Netz)
        const result = await httpRead(url, { headers, timeoutMs: TIMEOUT_MS }, async (res, alive) => {
          if (res.status === 304) return { kind: "unchanged" as const };
          if (!res.ok) return { kind: "error" as const, message: `HTTP ${res.status}` };
          return { kind: "ok" as const, schedule: parseSchedule(JSON.parse(await readText(res, alive))), etag: res.headers.get("ETag") };
        });
        if (result.kind === "unchanged" && stored) {
          stored.fetchedAt = Date.now();
          await idbSet("schedules", ev.id, stored);
          if (scheduleState.eventId === ev.id) scheduleState.fetchedAt = stored.fetchedAt;
          return;
        }
        if (result.kind !== "ok") {
          lastError = result.kind === "error" ? result.message : "HTTP 304";
          continue;
        }
        const { schedule } = result;
        const next: Stored = { format: FORMAT, schedule, etag: result.etag, fetchedAt: Date.now(), url };
        await idbSet("schedules", ev.id, next).catch(() => {});
        // Mit dem vergleichen, was die App gerade zeigt: `stored` kann älter sein, wenn zwei
        // Aufrufer kurz nacheinander laden – dieselbe Änderung würde sonst doppelt gemeldet.
        let before = stored && stored.url === url ? stored.schedule : null;
        let diff: ScheduleDiff | null = null;
        if (scheduleState.eventId === ev.id) {
          if (scheduleState.json) before = jsonUrl === url ? scheduleState.json : null;
          const events = scheduleState.hubEvents;
          if (before) diff = compare({ json: before, events }, { json: schedule, events });
          scheduleState.json = schedule;
          jsonUrl = url;
          scheduleState.fetchedAt = next.fetchedAt;
          rebuild();
        }
        const shown = scheduleState.schedule ?? schedule;
        await Promise.allSettled([...scheduleListeners].map((fn) => fn(ev.id, shown, { etag: next.etag, url }, diff)));
        return;
      } catch (e) {
        lastError = errorText(e);
      }
    }
    if (scheduleState.eventId === ev.id) scheduleState.error = lastError || "Unbekannter Fehler";
  } finally {
    scheduleState.loading = false;
  }
}

// --- Favoriten ------------------------------------------------------------------
// Favoriten gibt es nur mit API-Token: Sie gehören zum Hub-Konto.
// In IndexedDB liegt nur eine Offline-Kopie des Hub-Stands plus eine Warteschlange für
// Änderungen, die noch nicht beim Hub angekommen sind. Ohne Token: keine Favoriten.

interface FavStored {
  ids: string[];
  pending: { guid: string; on: boolean }[];
}

export const favorites = $state<{
  eventId: string;
  ids: string[];
  syncing: boolean;
  /** Änderungen, die gerade noch zum Hub unterwegs sind */
  queued: number;
  /** Letzter Abgleich fehlgeschlagen ("" = nein) */
  syncError: string;
  /** Dasselbe für die Anzeige – leer, solange einfach nur das Netz fehlt und nichts auf den Hub wartet */
  syncNotice: string;
  syncedAt: number | null;
}>({ eventId: "", ids: [], syncing: false, queued: 0, syncError: "", syncNotice: "", syncedAt: null });

type FavListener = (eventId: string, ids: string[]) => void;
const favListeners = new Set<FavListener>();
/** Wird nach jeder Änderung der Favoriten aufgerufen (z. B. für Erinnerungen). */
export function onFavoritesChanged(fn: FavListener): () => void {
  favListeners.add(fn);
  return () => favListeners.delete(fn);
}
function emitFavorites() {
  // Zuhörer laufen ohne Abhängigkeitsverfolgung: Aufrufe aus einem $effect heraus sollen
  // den Effekt nicht an favorites binden (sonst Endlosschleife, siehe SchedulePage).
  untrack(() => {
    for (const fn of favListeners) fn(favorites.eventId, [...favorites.ids]);
  });
}

async function readFav(eventId: string): Promise<FavStored> {
  try {
    const raw = await idbGet<FavStored>("favorites", eventId);
    return raw && Array.isArray(raw.ids) && Array.isArray(raw.pending) ? raw : { ids: [], pending: [] };
  } catch {
    return { ids: [], pending: [] };
  }
}

/** Lesen und Schreiben am Stück: Sonst überschreibt ein laufender Abgleich, was inzwischen angetippt wurde. */
let favLock: Promise<unknown> = Promise.resolve();
function updateFav(eventId: string, change: (v: FavStored) => void): Promise<FavStored> {
  const run = favLock.then(async () => {
    const v = await readFav(eventId);
    change(v);
    await idbSet("favorites", eventId, JSON.parse(JSON.stringify(v))).catch(() => {});
    return v;
  });
  favLock = run.catch(() => {});
  return run;
}

/** Vorgemerkte Änderungen auf eine Liste anwenden */
function applyOps(ids: string[], ops: FavStored["pending"]): string[] {
  const out = new Set(ids);
  for (const { guid, on } of ops) {
    if (on) out.add(guid);
    else out.delete(guid);
  }
  return [...out];
}

/** Favoriten sind nur mit API-Token der Veranstaltung verfügbar. */
export function favoritesEnabled(): boolean {
  return !!currentToken();
}

export async function loadFavorites(eventId: string): Promise<void> {
  const id = getEvent(eventId).id;
  favorites.eventId = id;
  favorites.syncError = favorites.syncNotice = "";
  const ids = favoritesEnabled() ? (await readFav(id)).ids : [];
  if (favorites.eventId !== id) return;
  favorites.ids = ids;
  emitFavorites();
  void syncFavorites();
}

/** Nach Token-Änderung: Offline-Kopie verwerfen und neu vom Hub laden. */
export async function resetFavorites(eventId: string): Promise<void> {
  const id = getEvent(eventId).id;
  await idbDelete("favorites", id).catch(() => {});
  favorites.syncedAt = null;
  await loadFavorites(id);
}

export async function toggleFavorite(guid: string): Promise<void> {
  if (!favoritesEnabled()) return;
  await queue(favorites.eventId, (ids) => [{ guid, on: !ids.includes(guid) }]);
  void syncFavorites();
}

/** Änderungen vormerken: sofort in der Offline-Kopie und der Anzeige, danach per Abgleich im Hub. */
async function queue(eventId: string, ops: (ids: string[]) => FavStored["pending"]): Promise<void> {
  const next = await updateFav(eventId, (v) => {
    const list = ops(v.ids);
    const touched = new Set(list.map((p) => p.guid));
    v.pending = [...v.pending.filter((p) => !touched.has(p.guid)), ...list];
    v.ids = applyOps(v.ids, list);
  });
  if (favorites.eventId !== eventId) return;
  favorites.ids = next.ids;
  emitFavorites();
}

/**
 * Mehrere Einträge zu Favoriten machen (Import) und auf den Hub warten.
 * refused: kennt der Hub nicht; error: Verbindung abgebrochen, der Rest folgt beim nächsten Abgleich.
 */
export async function addFavorites(guids: string[]): Promise<{ added: number; refused: number; error: string }> {
  const eventId = favorites.eventId;
  if (!favoritesEnabled() || !eventId) return { added: 0, refused: 0, error: "" };
  await queue(eventId, (ids) => guids.filter((g) => !ids.includes(g)).map((guid) => ({ guid, on: true })));
  let left = new Set<string>();
  // Ein schon laufender Abgleich kann gerade enden, ohne die neuen Einträge gesehen zu haben
  for (let i = 0; i < 3; i++) {
    await syncFavorites();
    left = new Set((await readFav(eventId)).pending.map((p) => p.guid));
    if (favorites.syncError || !guids.some((g) => left.has(g))) break;
  }
  const have = new Set((await readFav(eventId)).ids);
  const waiting = guids.filter((g) => left.has(g)).length;
  const added = guids.filter((g) => have.has(g) && !left.has(g)).length;
  return { added, refused: guids.length - added - waiting, error: waiting ? favorites.syncError || "offline" : "" };
}

let syncRunning: Promise<void> | null = null;

/** Gleicht Favoriten mit dem Hub ab (nur mit API-Token). Fehler werden angezeigt, nicht geworfen. */
export function syncFavorites(): Promise<void> {
  if (!syncRunning) syncRunning = syncAll().finally(() => (syncRunning = null));
  return syncRunning;
}

async function syncAll(): Promise<void> {
  for (let i = 0; i < 5; i++) {
    await doSync();
    // Während der letzten Abfrage angetippt? Dann gleich noch einmal, sonst erst beim nächsten Abgleich.
    if (favorites.syncError || !favoritesEnabled() || !(await readFav(favorites.eventId)).pending.length) return;
  }
}

async function doSync(): Promise<void> {
  if (!favoritesEnabled() || !favorites.eventId) return;
  const eventId = favorites.eventId;
  favorites.syncing = true;
  favorites.syncError = "";
  try {
    // 1. Warteschlange abarbeiten (immer frisch gelesen: inzwischen kann etwas dazugekommen sein)
    for (;;) {
      const { pending } = await readFav(eventId);
      // Veranstaltung gewechselt: Der Rest gehört zu einem anderen Hub und wartet dort
      if (favorites.eventId !== eventId) return;
      favorites.queued = pending.length;
      const op = pending[0];
      if (!op) break;
      try {
        await setHubFavorite(op.guid, op.on);
      } catch (e) {
        // Unbekanntes Event (z. B. nur in externem Fahrplan) → verwerfen, sonst später erneut
        if (!(e instanceof ApiError && (e.status === 404 || e.status === 422))) throw e;
      }
      await updateFav(eventId, (v) => {
        v.pending = v.pending.filter((p) => p.guid !== op.guid || p.on !== op.on);
      });
    }

    // 2. Stand aus dem Hub übernehmen
    const remote = await listFavoriteEventIds();
    if (favorites.eventId !== eventId) return;

    const stored = await updateFav(eventId, (v) => {
      // Was während der Abfrage angetippt wurde, bleibt und geht beim nächsten Abgleich raus
      v.ids = applyOps(remote, v.pending);
    });
    if (favorites.eventId === eventId) {
      favorites.syncNotice = "";
      favorites.ids = stored.ids;
      favorites.syncedAt = Date.now();
      emitFavorites();
    }
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 0;
    favorites.syncError =
      status === 401 || status === 403
        ? t({ de: "Dein Token gilt nicht mehr oder darf keine Favoriten ändern.", en: "Your token is no longer valid or may not change favourites." })
        : errorText(e);
    if (!isNetworkError(e)) favorites.syncNotice = favorites.syncError;
    else {
      const waiting = (await readFav(eventId)).pending.length;
      favorites.syncNotice = waiting
        ? t({ de: "Der Hub ist gerade nicht erreichbar. Deine Änderungen folgen, sobald es wieder klappt.", en: "The Hub cannot be reached right now. Your changes will follow once it works again." })
        : "";
    }
  } finally {
    favorites.syncing = false;
    favorites.queued = 0;
  }
}
