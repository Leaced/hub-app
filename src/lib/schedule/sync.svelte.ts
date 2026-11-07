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

// --- Favoriten (lokal, pro Veranstaltung) ---------------------------------------

export const favorites = $state<{ eventId: string; ids: string[] }>({ eventId: "", ids: [] });

export async function loadFavorites(eventId: string): Promise<void> {
  const id = getEvent(eventId).id;
  favorites.eventId = id;
  try {
    favorites.ids = (await idbGet<string[]>("favorites", id)) ?? [];
  } catch {
    favorites.ids = [];
  }
}

export async function toggleFavorite(guid: string): Promise<void> {
  const set = new Set(favorites.ids);
  if (set.has(guid)) set.delete(guid);
  else set.add(guid);
  favorites.ids = [...set];
  await idbSet("favorites", favorites.eventId, [...set]).catch(() => {});
}
