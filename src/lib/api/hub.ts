/**
 * Endpunkte der Hub-API v2, die die App nutzt.
 * Neue Endpunkte einfach hier ergänzen.
 */
import { getEvent } from "$lib/config/events";
import { currentToken, settings } from "$lib/core/settings.svelte";
import { apiV2 } from "./client";
import type { Assembly, Badge, DataWrapper, Paginated, Project } from "./types";

export interface ListQuery {
  page?: number;
  pageSize?: number;
  sortBy?: "id" | "name" | "created";
  sortOrder?: "asc" | "desc";
}

type Query = Record<string, string | number | undefined>;

/** Kurzzeit-Cache, damit Hin- und Herwechseln zwischen Seiten nicht jedes Mal neu lädt. */
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; value: Promise<unknown> }>();

export function clearCache(): void {
  cache.clear();
}

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value as Promise<T>;
  const value = load();
  cache.set(key, { at: Date.now(), value });
  value.catch(() => cache.delete(key)); // Fehler nicht cachen
  return value;
}

/**
 * Holt alle Seiten einer paginierten Liste: erst Seite 1, dann den Rest parallel
 * (höchstens 4 gleichzeitig).
 */
export function fetchAll<T>(path: string, query: Query = {}, maxPages = 40, useCache = true): Promise<T[]> {
  const key = `${getEvent(settings.eventId).id}|${currentToken() ? "auth" : "anon"}|${path}|${JSON.stringify(query)}`;
  const load = async () => {
    const pageSize = 100;
    const get = (page: number) => apiV2<Paginated<T>>(path, { query: { pageSize, ...query, page } });
    const first = await get(1);
    const pages = Math.min(maxPages, Math.ceil(first.pagination.total / (first.pagination.page_size || pageSize)));
    const rest: T[][] = [];
    const todo = Array.from({ length: Math.max(0, pages - 1) }, (_, i) => i + 2);
    const worker = async () => {
      for (let p = todo.shift(); p !== undefined; p = todo.shift()) {
        rest[p] = (await get(p)).data;
      }
    };
    await Promise.all(Array.from({ length: 4 }, worker));
    return [...first.data, ...rest.flat()];
  };
  return useCache ? cached(key, load) : load();
}

// --- Assemblies ---------------------------------------------------------------

export const listAssemblies = () => fetchAll<Assembly>("/assemblies/", { sortBy: "name", sortOrder: "asc" });

export const getAssembly = async (id: string) => (await apiV2<DataWrapper<Assembly>>(`/assemblies/${id}/`)).data;

// --- Projekte -----------------------------------------------------------------

export const listProjects = () => fetchAll<Project>("/projects/", { sortBy: "name", sortOrder: "asc" });

// --- Badges -------------------------------------------------------------------

export const listBadges = (assemblyId?: string) =>
  fetchAll<Badge>("/badges/", { sortBy: "name", sortOrder: "asc", assemblyID: assemblyId });

/** Badges, die dem angemeldeten Benutzer verliehen wurden. Braucht Token mit read_private. */
export const listMyBadges = () => fetchAll<Badge>("/badges/", { awarded: "true", sortBy: "name", sortOrder: "asc" });

/** Löst ein Badge ein. Braucht Token mit Scope "interact". Gibt zurück, ob es neu verliehen wurde. */
export async function redeemBadge(token: string): Promise<boolean> {
  clearCache();
  const res = await apiV2<DataWrapper<{ awarded: boolean }>>("/badges/redeem/", {
    method: "POST",
    body: { token },
  });
  return res.data.awarded;
}

// --- Favoriten (Fahrplan-Events) ------------------------------------------------
// Die Event-ID im Hub ist dieselbe wie die guid in schedule.json.
// Scopes: read_favorites (lesen), write_favorites (ändern).

/** IDs aller Events, die der Benutzer im Hub favorisiert hat. Ungecacht. */
export async function listFavoriteEventIds(): Promise<string[]> {
  const events = await fetchAll<{ id: string }>("/events/", { favorited: "true" }, 40, false);
  return events.map((e) => e.id);
}

export async function setHubFavorite(eventId: string, on: boolean): Promise<void> {
  await apiV2(`/events/${encodeURIComponent(eventId)}/favorite/`, { method: on ? "POST" : "DELETE" });
}

// --- Auth ---------------------------------------------------------------------

export interface Me {
  user: { username?: string | null; display_name?: string | null };
  token?: { scopes?: string[]; name?: string } | null;
}

export const getMe = async () => (await apiV2<DataWrapper<Me>>("/auth/me/")).data;
