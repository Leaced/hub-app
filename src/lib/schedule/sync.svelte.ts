/**
 * Fahrplan offline: zuerst aus dem Speicher anzeigen, dann im Hintergrund aktualisieren
 * (höchstens alle 15 Minuten, mit ETag – unverändert = kaum Datenverkehr).
 */
import { getEvent, type EventConfig } from "$lib/config/events";
import { isTauri } from "$lib/core/platform";
import { idbGet, idbSet } from "$lib/storage/idb";
import { parseSchedule } from "./parse";
import type { Schedule } from "./types";

const MAX_AGE_MS = 15 * 60 * 1000;
const TIMEOUT_MS = 30_000;

interface Stored {
  schedule: Schedule;
  etag: string | null;
  fetchedAt: number;
  url: string;
}

export const scheduleState = $state<{
  eventId: string;
  schedule: Schedule | null;
  fetchedAt: number | null;
  loading: boolean;
  error: string;
}>({ eventId: "", schedule: null, fetchedAt: null, loading: false, error: "" });

type ScheduleListener = (eventId: string, schedule: Schedule, meta: { etag: string | null; url: string }) => void;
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

async function httpFetch(): Promise<typeof fetch> {
  return isTauri() ? ((await import("@tauri-apps/plugin-http")).fetch as typeof fetch) : fetch;
}

/** Lädt den Fahrplan der Veranstaltung: Speicher sofort, Netz bei Bedarf. */
export async function loadSchedule(eventId: string, force = false): Promise<void> {
  const ev = getEvent(eventId);
  if (scheduleState.eventId !== ev.id) {
    scheduleState.eventId = ev.id;
    scheduleState.schedule = null;
    scheduleState.fetchedAt = null;
    scheduleState.error = "";
  }

  let stored: Stored | undefined;
  try {
    stored = await idbGet<Stored>("schedules", ev.id);
  } catch {
    /* Speicher nicht verfügbar → nur online */
  }
  if (stored && scheduleState.eventId === ev.id && !scheduleState.schedule) {
    scheduleState.schedule = stored.schedule;
    scheduleState.fetchedAt = stored.fetchedAt;
  }

  const fresh = stored && Date.now() - stored.fetchedAt < MAX_AGE_MS;
  if (fresh && !force) return;
  if (scheduleState.loading) return;

  scheduleState.loading = true;
  scheduleState.error = "";
  try {
    const f = await httpFetch();
    let lastError = "";
    for (const url of scheduleUrls(ev)) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
      try {
        const headers: Record<string, string> = { Accept: "application/json" };
        if (stored?.etag && stored.url === url) headers["If-None-Match"] = stored.etag;
        const res = await f(url, { headers, signal: ctrl.signal });
        if (res.status === 304 && stored) {
          stored.fetchedAt = Date.now();
          await idbSet("schedules", ev.id, stored);
          if (scheduleState.eventId === ev.id) scheduleState.fetchedAt = stored.fetchedAt;
          return;
        }
        if (!res.ok) {
          lastError = `HTTP ${res.status}`;
          continue;
        }
        const schedule = parseSchedule(await res.json());
        const next: Stored = { schedule, etag: res.headers.get("ETag"), fetchedAt: Date.now(), url };
        await idbSet("schedules", ev.id, $state.snapshot(next) as Stored).catch(() => {});
        if (scheduleState.eventId === ev.id) {
          scheduleState.schedule = schedule;
          scheduleState.fetchedAt = next.fetchedAt;
        }
        for (const fn of scheduleListeners) fn(ev.id, schedule, { etag: next.etag, url });
        return;
      } catch (e) {
        lastError = e instanceof Error ? (e.name === "AbortError" ? "Zeitüberschreitung" : e.message) : String(e);
      } finally {
        clearTimeout(timer);
      }
    }
    if (scheduleState.eventId === ev.id) scheduleState.error = lastError || "Unbekannter Fehler";
  } finally {
    scheduleState.loading = false;
  }
}

// --- Favoriten ------------------------------------------------------------------
// Lokal in IndexedDB, mit API-Token zusätzlich mit dem Hub abgeglichen:
//  - Beim ersten Abgleich werden lokale und Hub-Favoriten zusammengeführt.
//  - Danach ist der Hub führend; lokale Änderungen landen in einer Warteschlange und
//    werden nachgereicht, sobald der Hub erreichbar ist (auch offline nutzbar).

interface FavStored {
  ids: string[];
  pending: { guid: string; on: boolean }[];
  synced: boolean;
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
  for (const fn of favListeners) fn(favorites.eventId, [...favorites.ids]);
}

async function readFav(eventId: string): Promise<FavStored> {
  try {
    const raw = await idbGet<FavStored | string[]>("favorites", eventId);
    if (Array.isArray(raw)) return { ids: raw, pending: [], synced: false };
    return raw ?? { ids: [], pending: [], synced: false };
  } catch {
    return { ids: [], pending: [], synced: false };
  }
}
async function writeFav(eventId: string, v: FavStored): Promise<void> {
  await idbSet("favorites", eventId, JSON.parse(JSON.stringify(v))).catch(() => {});
}

export async function loadFavorites(eventId: string): Promise<void> {
  const id = getEvent(eventId).id;
  favorites.eventId = id;
  favorites.ids = (await readFav(id)).ids;
  emitFavorites();
  void syncFavorites();
}

export async function toggleFavorite(guid: string): Promise<void> {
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
  const { settings } = await import("$lib/core/settings.svelte");
  if (!settings.apiToken || !favorites.eventId) return;
  const { listFavoriteEventIds, setHubFavorite } = await import("$lib/api/hub");
  const { ApiError } = await import("$lib/api/client");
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

    // 2. Stand aus dem Hub holen
    let remote = await listFavoriteEventIds();

    // 3. Erster Abgleich: lokale Favoriten, die im Hub fehlen, hochladen
    if (!stored.synced) {
      for (const guid of stored.ids.filter((x) => !remote.includes(x))) {
        try {
          await setHubFavorite(guid, true);
          remote = [...remote, guid];
        } catch (e) {
          if (!(e instanceof ApiError && (e.status === 404 || e.status === 422))) throw e;
          remote = [...remote, guid]; // lokal behalten, auch wenn der Hub das Event nicht kennt
        }
      }
      stored.synced = true;
    }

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
