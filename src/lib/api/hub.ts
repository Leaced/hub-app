/**
 * Endpunkte der Hub-API v2, die die App nutzt.
 * Neue Endpunkte einfach hier ergänzen.
 */
import { getEvent } from "$lib/config/events";
import { currentToken, settings } from "$lib/core/settings.svelte";
import { apiV2 } from "./client";
import type { Assembly, Badge, Conference, DataWrapper, HubEvent, HubUser, Image, Language, Message, MetaNavItem, Paginated, Profile, Project, Room, Track, Translated } from "./types";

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
  return fetchPages<T>(path, query, maxPages, useCache).then((r) => r.items);
}

/** total: Anzahl laut Hub. Fällt beim Blättern ein Eintrag weg, rutscht ein anderer durch – dann fehlt er in items. */
function fetchPages<T>(path: string, query: Query, maxPages: number, useCache: boolean): Promise<{ items: T[]; total: number }> {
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
    // Doppelte Einträge entfernen: Ändern sich Daten während des Blätterns, können Einträge
    // auf zwei Seiten landen – Listen mit Schlüsseln ({#each … (id)}) würden sonst abstürzen.
    const seen = new Set<unknown>();
    const items = [...first.data, ...rest.flat()].filter((item) => {
      const id = (item as { id?: unknown } | null)?.id;
      if (id === undefined) return item != null;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    return { items, total: first.pagination.total };
  };
  return useCache ? cached(key, load) : load();
}

/** Anzahl der Einträge einer Liste (lädt nur einen Eintrag). */
export async function countOf(path: string, query: Query = {}, base?: { apiBase: string; apiV2Prefix: string }): Promise<number> {
  const r = await apiV2<Paginated<unknown> | unknown[]>(path, { query: { pageSize: 1, page: 1, ...query }, base });
  if (Array.isArray(r)) return r.length;
  return r.pagination?.total ?? r.data?.length ?? 0;
}

/**
 * Anzahl der Einträge und, falls die API danach sortieren kann, der zuletzt angelegte – zeigt mit
 * einer kleinen Antwort, ob eine Liste noch stimmt. Nach Anlage sortieren geht nur bei Assemblies
 * (Hub: apiv2/schemas/pagination.py, validate_sort_by).
 */
export async function probeList(kind: "assemblies" | "projects" | "badges"): Promise<{ total: number; newest: string | null }> {
  const byDate = kind === "assemblies";
  const query = { pageSize: 1, page: 1, ...(byDate ? { sortBy: "created", sortOrder: "desc" } : {}) };
  const r = await apiV2<Paginated<{ id: string }>>(`/${kind}/`, { query });
  return { total: r.pagination.total, newest: byDate ? (r.data[0]?.id ?? null) : null };
}

/** ID eines Eintrags anhand seines Slugs (für Links aus Hub-Seiten). null = nicht gefunden. */
export async function findIdBySlug(type: "assemblies" | "projects" | "events" | "rooms", slug: string): Promise<string | null> {
  const r = await apiV2<Paginated<{ id: string; slug?: string }>>(`/${type}/`, { query: { slug, pageSize: 1, page: 1 } });
  // Nur ein echter Treffer zählt – sonst öffnete ein Link ohne Ziel irgendeinen anderen Eintrag
  return r.data?.find((x) => x.slug === slug)?.id ?? null;
}

// --- Assemblies ---------------------------------------------------------------

// Ganze Listen: Seiten nehmen loadList() aus $lib/hub/lists.ts (gespeichert, lädt nur nach, was nötig ist)

export const listAssemblies = () => fetchAll<Assembly>("/assemblies/", { sortBy: "name", sortOrder: "asc" }, 40, false);

export const getAssembly = async (id: string) => (await apiV2<DataWrapper<Assembly>>(`/assemblies/${id}/`)).data;

// --- Projekte -----------------------------------------------------------------

export const listProjects = () => fetchAll<Project>("/projects/", { sortBy: "name", sortOrder: "asc" }, 40, false);

// --- Favoriten des Kontos (für das eigene Profil, wie „Meine Favoriten“ im Hub) ---------

export const listFavoriteAssemblies = () => fetchAll<Assembly>("/assemblies/", { favorited: "true", sortBy: "name", sortOrder: "asc" }, 10, false);
export const listFavoriteProjects = () => fetchAll<Project>("/projects/", { favorited: "true", sortBy: "name", sortOrder: "asc" }, 10, false);
export const listFavoriteEvents = () => fetchAll<HubEvent>("/events/", { favorited: "true" }, 10, false);

// --- Badges -------------------------------------------------------------------

export const getBadge = async (id: string) => (await apiV2<DataWrapper<Badge>>(`/badges/${encodeURIComponent(id)}/`)).data;

export const listBadges = (assemblyId?: string) =>
  fetchAll<Badge>("/badges/", { sortBy: "name", sortOrder: "asc", assemblyID: assemblyId });

/** Badges, die dem angemeldeten Benutzer verliehen wurden. Braucht Token mit read_private. */
export const listMyBadges = () => fetchAll<Badge>("/badges/", { awarded: "true", sortBy: "name", sortOrder: "asc" });

/** Eigene, angenommene Badges (für die Badge-Verwaltung; „angenommen“ ändert nur der Hub) */
export const listAcceptedBadges = () => fetchAll<Badge>("/badges/", { accepted: "true", sortBy: "name", sortOrder: "asc" }, 40, false);

/** Eigene Badges mit dieser Sichtbarkeit (public, friends, club, clubANDfriends, private) */
export const listBadgesByVisibility = (visibility: string) =>
  fetchAll<Badge>("/badges/", { visibility, sortBy: "name", sortOrder: "asc" }, 40, false);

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

// --- Favoriten für Assemblies und Projekte -------------------------------------------
// Gleiche Scopes wie bei Events (read_favorites/write_favorites).

export type FavoriteKind = "assemblies" | "projects" | "events";

export const listFavoriteIds = async (kind: Exclude<FavoriteKind, "events">): Promise<string[]> =>
  (await fetchAll<{ id: string }>(`/${kind}/`, { favorited: "true" }, 40, false)).map((x) => x.id);

export async function setHubFavoriteOf(kind: FavoriteKind, id: string, on: boolean): Promise<void> {
  clearCache();
  await apiV2(`/${kind}/${encodeURIComponent(id)}/favorite/`, { method: on ? "POST" : "DELETE" });
}

// --- Veranstaltung, Metanav, Räume, Tracks, Events ------------------------------------

export const getConference = async () => (await apiV2<DataWrapper<Conference>>("/conference/", { auth: false })).data;

/** Liste ohne Paginierung (Hub liefert ein einfaches Array). */
export const listMetaNav = () => apiV2<MetaNavItem[]>("/metanav/", { auth: false });

export const listRooms = () => fetchAll<Room>("/rooms/", { sortBy: "name", sortOrder: "asc" });

export async function listTracks(): Promise<Track[]> {
  const res = await apiV2<Track[] | Paginated<Track>>("/conference/tracks/", { auth: false });
  return Array.isArray(res) ? res : res.data;
}

/** Sprachen mit Namen, auch Gebärdensprachen. Ältere Hub-Versionen kennen den Endpunkt nicht. */
export const listLanguages = () => fetchAll<Language>("/languages/", {}, 5);

/** Alle Events des Hubs (auch Self-organized Sessions und Events ohne Raum). */
export async function listHubEvents(): Promise<HubEvent[]> {
  const load = () => fetchPages<HubEvent>("/events/", { sortBy: "id", sortOrder: "asc" }, 100, false);
  const first = await load();
  if (first.items.length >= first.total) return first.items;
  // Unvollständig: Was fehlt, würde als „entfällt“ und beim nächsten Mal als „neu“ gemeldet
  const second = await load();
  return second.items.length >= first.items.length ? second.items : first.items;
}

// --- Projekte (Detail) ---------------------------------------------------------------

export const getProject = async (id: string) => (await apiV2<DataWrapper<Project>>(`/projects/${id}/`)).data;

// --- Nachrichten (Scope "messages") ----------------------------------------------------

export function listMessages(box: "received" | "sent"): Promise<Message[]> {
  return fetchAll<Message>("/messages/", { [box]: "true", sortBy: "timestamp", sortOrder: "desc" }, 20, false);
}

export async function countUnread(): Promise<number> {
  const res = await apiV2<Paginated<Message>>("/messages/", { query: { received: "true", read: "false", pageSize: 1, page: 1 } });
  return res.pagination.total;
}

export const getMessage = async (id: string) => (await apiV2<DataWrapper<Message>>(`/messages/${id}/`)).data;

export async function markRead(ids: string[]): Promise<void> {
  if (ids.length) await apiV2("/messages/read/", { method: "PATCH", body: { message_ids: ids } });
}

export const deleteMessage = (id: string) => apiV2(`/messages/${id}/`, { method: "DELETE" });

export async function sendMessage(recipient: string, subject: string, body: string): Promise<Message> {
  const res = await apiV2<DataWrapper<Message>>("/messages/", {
    method: "POST",
    body: { recipient_username: recipient, subject, body },
  });
  return res.data;
}

// --- Benutzer --------------------------------------------------------------------------

export const getUser = async (username: string) => (await apiV2<DataWrapper<HubUser>>(`/users/${encodeURIComponent(username)}`)).data;

/** Profil einer beteiligten Person; guid: jede, unter der sie im Fahrplan steht */
export const getProfile = async (guid: string) => (await apiV2<DataWrapper<Profile>>(`/profiles/${encodeURIComponent(guid)}/`)).data;

/** Profil zum Kurzcode aus der Adresse (/profile/CODE/), null = nicht gefunden */
export async function getProfileByCode(code: string): Promise<Profile | null> {
  const r = await apiV2<Paginated<Profile>>("/profiles/", { query: { code, pageSize: 1, page: 1 } });
  return r.data.find((p) => p.code?.toUpperCase() === code.toUpperCase()) ?? null;
}

// --- Auth ---------------------------------------------------------------------

/** /auth/me/ (apiv2/schemas/auth.py: IntrospectionOut). Profilfelder nur mit Scope "profile". */
export interface Me {
  user: {
    username?: string | null;
    display_name?: string | null;
    description?: Translated | null;
    slug?: string | null;
    pronouns?: string | null;
    status?: string | null;
    avatar?: Image | null;
    dect?: string[] | null;
  };
  token?: { scopes?: string[]; name?: string; valid_until?: string | null } | null;
}

export const getMe = async (token?: string) => (await apiV2<DataWrapper<Me>>("/auth/me/", { token })).data;

/** Macht den Token im Hub ungültig (endgültig). */
export const revokeToken = (token: string) => apiV2("/auth/revoke/", { method: "POST", token });
