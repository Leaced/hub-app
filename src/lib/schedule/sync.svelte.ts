/**
 * Fahrplan offline: zuerst aus dem Speicher anzeigen, dann im Hintergrund aktualisieren
 * (höchstens alle 15 Minuten, mit ETag – unverändert = kaum Datenverkehr).
 *
 * Der angezeigte Fahrplan = schedule.json + Events aus der Hub-API (/events/, alle 30 Min.),
 * damit auch Self-organized Sessions und Events ohne Raum enthalten sind (merge.ts).
 */
import { untrack } from "svelte";
import { ApiError } from "$lib/api/client";
import { listFavoriteEventIds, listHubEvents, setHubFavorite } from "$lib/api/hub";
import { httpRead } from "$lib/core/net";
import type { HubEvent } from "$lib/api/types";
import { pickTranslated } from "$lib/core/i18n";
import { settings } from "$lib/core/settings.svelte";
import { hubMeta } from "$lib/hub/meta.svelte";
import { cachedResource } from "$lib/storage/idb";
import { hubEventToSession, mergeSchedule, type MergeContext } from "./merge";
import { getEvent, type EventConfig } from "$lib/config/events";
import { currentToken } from "$lib/core/settings.svelte";
import { idbDelete, idbGet, idbSet } from "$lib/storage/idb";
import { parseSchedule } from "./parse";
import type { Schedule, Session } from "./types";

const MAX_AGE_MS = 15 * 60 * 1000;
const TIMEOUT_MS = 30_000;

/** Erhöhen, wenn parse.ts neue Felder liest – sonst bliebe bei unverändertem Fahrplan (304) der alte Stand. */
const FORMAT = 2;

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

const EVENTS_MAX_AGE_MS = 30 * 60 * 1000;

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

/** Einträge, die nur im Hub stehen (nicht in schedule.json) – für den Vergleich zweier Stände */
function hubOnly(events: HubEvent[]): Session[] {
  const inJson = new Set(scheduleState.json?.sessions.map((s) => s.guid));
  const ctx = mergeContext();
  return events.filter((e) => e && !inJson.has(e.id)).flatMap((e) => hubEventToSession(e, [], ctx) ?? []);
}

/** diff: Einträge nur aus dem Hub vor und nach dem Laden (fehlt beim ersten Laden) */
type HubEventsListener = (eventId: string, schedule: Schedule, diff: { before: Session[]; after: Session[] } | null) => void;
const hubListeners = new Set<HubEventsListener>();
/** Wird aufgerufen, wenn Hub-Events (neu) eingemischt wurden – für Änderungsmeldungen. */
export function onHubEventsUpdated(fn: HubEventsListener): () => void {
  hubListeners.add(fn);
  return () => hubListeners.delete(fn);
}

/** Hub-Events laden (Cache, alle 30 Min. neu) und einmischen. */
async function loadHubEvents(eventId: string, force: boolean): Promise<void> {
  const apply = (events: HubEvent[]) => {
    if (scheduleState.eventId !== eventId) return;
    const before = scheduleState.hubEvents;
    scheduleState.hubEvents = events;
    rebuild();
    const diff = before.length && events.length ? { before: hubOnly(before), after: hubOnly(events) } : null;
    if (scheduleState.schedule) for (const fn of hubListeners) fn(eventId, scheduleState.schedule, diff);
  };
  try {
    if (force) {
      // Direkt nach dem Start (z. B. über eine Benachrichtigung) ist der letzte Stand noch nicht
      // geladen – ohne ihn gäbe es nichts zu vergleichen.
      if (!scheduleState.hubEvents.length) {
        const cached = await idbGet<{ value: HubEvent[] }>("cache", `${eventId}:events`).catch(() => undefined);
        if (cached?.value?.length && !scheduleState.hubEvents.length) apply(cached.value);
      }
      const events = await listHubEvents();
      await idbSet("cache", `${eventId}:events`, { at: Date.now(), value: events }).catch(() => {});
      return apply(events);
    }
    apply(await cachedResource(`${eventId}:events`, EVENTS_MAX_AGE_MS, listHubEvents, apply));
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
  diff: { before: Session[]; after: Session[] } | null,
) => void;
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

/** Lädt den Fahrplan der Veranstaltung: Speicher sofort, Netz bei Bedarf. */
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
  const events = loadHubEvents(ev.id, force);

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
    scheduleState.fetchedAt = stored.fetchedAt;
    rebuild();
  }

  const fresh = stored && Date.now() - stored.fetchedAt < MAX_AGE_MS;
  if (fresh && !force) return;
  if (scheduleState.loading) return events;

  scheduleState.loading = true;
  scheduleState.error = "";
  try {
    let lastError = "";
    for (const url of scheduleUrls(ev)) {
      try {
        const headers: Record<string, string> = { Accept: "application/json" };
        if (stored?.etag && stored.url === url) headers["If-None-Match"] = stored.etag;
        // Antwort innerhalb der Zeitgrenze auch lesen und auswerten (große Datei, langsames Netz)
        const result = await httpRead(url, { headers, timeoutMs: TIMEOUT_MS }, async (res) => {
          if (res.status === 304) return { kind: "unchanged" as const };
          if (!res.ok) return { kind: "error" as const, message: `HTTP ${res.status}` };
          return { kind: "ok" as const, schedule: parseSchedule(await res.json()), etag: res.headers.get("ETag") };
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
        if (scheduleState.eventId === ev.id) {
          scheduleState.json = schedule;
          scheduleState.fetchedAt = next.fetchedAt;
          rebuild();
        }
        const diff = stored && stored.url === url ? { before: stored.schedule.sessions, after: schedule.sessions } : null;
        for (const fn of scheduleListeners) fn(ev.id, scheduleState.schedule ?? schedule, { etag: next.etag, url }, diff);
        return;
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e);
      }
    }
    if (scheduleState.eventId === ev.id) scheduleState.error = lastError || "Unbekannter Fehler";
  } finally {
    scheduleState.loading = false;
    if (force) await events; // „Aktualisieren“ ist erst fertig, wenn beides da ist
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
  syncError: string;
  syncedAt: number | null;
}>({ eventId: "", ids: [], syncing: false, syncError: "", syncedAt: null });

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
async function writeFav(eventId: string, v: FavStored): Promise<void> {
  await idbSet("favorites", eventId, JSON.parse(JSON.stringify(v))).catch(() => {});
}

/** Favoriten sind nur mit API-Token der Veranstaltung verfügbar. */
export function favoritesEnabled(): boolean {
  return !!currentToken();
}

export async function loadFavorites(eventId: string): Promise<void> {
  const id = getEvent(eventId).id;
  favorites.eventId = id;
  favorites.syncError = "";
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
  const eventId = favorites.eventId;
  const stored = await readFav(eventId);
  const on = !stored.ids.includes(guid);
  stored.ids = on ? [...stored.ids, guid] : stored.ids.filter((x) => x !== guid);
  stored.pending = [...stored.pending.filter((p) => p.guid !== guid), { guid, on }];
  await writeFav(eventId, stored);
  if (favorites.eventId === eventId) favorites.ids = stored.ids;
  emitFavorites();
  void syncFavorites();
}

let syncRunning: Promise<void> | null = null;

/** Gleicht Favoriten mit dem Hub ab (nur mit API-Token). Fehler werden angezeigt, nicht geworfen. */
export function syncFavorites(): Promise<void> {
  if (!syncRunning) syncRunning = doSync().finally(() => (syncRunning = null));
  return syncRunning;
}

async function doSync(): Promise<void> {
  if (!favoritesEnabled() || !favorites.eventId) return;
  const eventId = favorites.eventId;
  favorites.syncing = true;
  favorites.syncError = "";
  try {
    const stored = await readFav(eventId);

    // 1. Warteschlange abarbeiten
    while (stored.pending.length) {
      const op = stored.pending[0];
      try {
        await setHubFavorite(op.guid, op.on);
      } catch (e) {
        // Unbekanntes Event (z. B. nur in externem Fahrplan) → verwerfen, sonst später erneut
        if (!(e instanceof ApiError && (e.status === 404 || e.status === 422))) throw e;
      }
      stored.pending.shift();
      await writeFav(eventId, stored);
    }

    // 2. Stand aus dem Hub übernehmen
    const remote = await listFavoriteEventIds();

    stored.ids = [...new Set(remote)];
    await writeFav(eventId, stored);
    if (favorites.eventId === eventId) {
      favorites.ids = stored.ids;
      favorites.syncedAt = Date.now();
      emitFavorites();
    }
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 0;
    favorites.syncError =
      status === 401 || status === 403
        ? "Token ohne Scope read_favorites/write_favorites"
        : e instanceof Error
          ? e.message
          : String(e);
  } finally {
    favorites.syncing = false;
  }
}
