/**
 * Favoriten für Assemblies und Projekte (Hub-API, Scopes read/write_favorites).
 *
 * Die Listen kommen aus dem Speicher (lists.ts), ihr Feld `favorited` kann also alt sein. Welche
 * Einträge Favoriten sind, fragt die App deshalb getrennt ab (nur die favorisierten, wenige Daten).
 * Änderungen in der App gelten sofort, bis der Hub sie bestätigt hat.
 */
import { listFavoriteIds, setHubFavoriteOf, type FavoriteKind } from "$lib/api/hub";
import { getEvent } from "$lib/config/events";
import { currentToken, settings } from "$lib/core/settings.svelte";
import { idbDelete, idbGet, idbSet } from "$lib/storage/idb";

type ListKind = Exclude<FavoriteKind, "events">;
const EVERY_MS = 60 * 1000;

const overrides = $state<Record<string, boolean>>({});
/** Stand des Hubs, je Veranstaltung und Art; fehlt = unbekannt */
let sets = $state.raw<Record<string, ReadonlySet<string>>>({});
/** Wann zuletzt in der App geändert (Infinity = noch unterwegs) */
const changedAt = new Map<string, number>();
const askedAt = new Map<string, number>();

const eventId = () => getEvent(settings.eventId).id;
const setKey = (kind: FavoriteKind, id = eventId()) => `${id}:fav:${kind}`;

const put = (key: string, ids: string[]) => (sets = { ...sets, [key]: new Set(ids) });

export function isFavorite(kind: FavoriteKind, id: string, fromApi: boolean | null | undefined): boolean {
  const k = `${kind}:${id}`;
  return k in overrides ? overrides[k] : (sets[setKey(kind)]?.has(id) ?? !!fromApi);
}

/** Stand aus dem Hub holen (höchstens jede Minute). Wirft nie; ohne Netz gilt der gespeicherte. */
export async function loadHubFavorites(kind: ListKind): Promise<void> {
  const token = currentToken();
  if (!token) return;
  const key = setKey(kind);
  if (!sets[key]) {
    const old = await idbGet<{ value: string[] }>("cache", key).catch(() => undefined);
    if (old && !sets[key] && currentToken() === token) put(key, old.value);
  }
  const now = Date.now();
  if (now - (askedAt.get(key) ?? 0) < EVERY_MS) return;
  askedAt.set(key, now);
  try {
    const ids = await listFavoriteIds(kind);
    if (currentToken() !== token) return;
    put(key, ids);
    // Was vor der Abfrage fertig war, steht jetzt im Stand des Hubs
    for (const [k, at] of changedAt) {
      if (k.startsWith(`${kind}:`) && at < now) {
        delete overrides[k];
        changedAt.delete(k);
      }
    }
    await idbSet("cache", key, { at: now, value: ids }).catch(() => {});
  } catch {
    askedAt.delete(key);
  }
}

/** Letzte Änderung je Eintrag: Schnelles Hin und Her (Rückgängig) muss in dieser Reihenfolge beim Hub ankommen */
const latest = new Map<string, Promise<unknown>>();

export async function changeHubFavorite(kind: FavoriteKind, id: string, on: boolean): Promise<void> {
  if (!currentToken()) return;
  const k = `${kind}:${id}`;
  overrides[k] = on;
  changedAt.set(k, Infinity);
  const before = latest.get(k) ?? Promise.resolve();
  const run = before.catch(() => {}).then(() => setHubFavoriteOf(kind, id, on));
  latest.set(k, run);
  try {
    await run;
  } catch (e) {
    if (latest.get(k) === run) overrides[k] = !on; // zurück
    throw e;
  } finally {
    if (latest.get(k) === run) {
      latest.delete(k);
      changedAt.set(k, Date.now());
    }
  }
}

/** Nach An- oder Abmelden: Favoriten gehören zum Konto */
export async function forgetHubFavorites(id: string): Promise<void> {
  sets = {};
  askedAt.clear();
  changedAt.clear();
  for (const k of Object.keys(overrides)) delete overrides[k];
  await Promise.all((["assemblies", "projects"] as const).map((kind) => idbDelete("cache", setKey(kind, id)).catch(() => {})));
}
