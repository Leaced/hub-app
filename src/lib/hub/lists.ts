/**
 * Assemblies, Projekte und Badges auf dem Gerät halten: Die Seiten erscheinen sofort (auch ohne
 * Netz) und laden möglichst wenig nach.
 *
 * Die API kennt weder ETag noch „geändert seit“. Statt jedes Mal alles zu laden, fragt die App
 * deshalb nur nach Anzahl und (bei Assemblies) neuestem Eintrag, eine kleine Antwort. Stimmt das,
 * gilt die gespeicherte Liste weiter; ganz neu kommt sie, wenn sich daran etwas ändert, sonst nach
 * FULL_EVERY_MS – so fallen auch geänderte Texte und Orte auf. Wer einen Eintrag öffnet, bekommt
 * ihn immer frisch, und die Liste merkt sich das.
 *
 * Favoriten stehen in favorites.svelte.ts: Das Feld `favorited` der gespeicherten Einträge veraltet.
 */
import { ApiError } from "$lib/api/client";
import { getAssembly, getProject, listAssemblies, listBadges, listProjects, probeList } from "$lib/api/hub";
import type { Assembly, Badge, Project } from "$lib/api/types";
import { getEvent } from "$lib/config/events";
import { currentToken, settings } from "$lib/core/settings.svelte";
import { idbDelete, idbGet, idbSet } from "$lib/storage/idb";

export const CHECK_EVERY_MS = 10 * 60 * 1000;
export const FULL_EVERY_MS = 3 * 60 * 60 * 1000;

interface Lists {
  assemblies: Assembly;
  projects: Project;
  badges: Badge;
}
type Kind = keyof Lists;

interface Stored<T> {
  /** Stand der ganzen Liste */
  at: number;
  /** zuletzt nach Neuem gefragt */
  checkedAt: number;
  value: T[];
}

const FULL: { [K in Kind]: () => Promise<Lists[K][]> } = {
  assemblies: listAssemblies,
  projects: listProjects,
  badges: () => listBadges(),
};

const keyOf = (kind: Kind, eventId = getEvent(settings.eventId).id) => `${eventId}:list:${kind}`;
const read = <K extends Kind>(key: string) => idbGet<Stored<Lists[K]>>("cache", key).catch(() => undefined);
const write = (key: string, v: Stored<unknown>) => idbSet("cache", key, v).catch(() => {});

/** Gleiche Anzahl und der neueste Eintrag (falls bekannt) ist schon dabei? (rein, testbar) */
export const unchanged = (list: { id: string }[], probe: { total: number; newest: string | null }): boolean =>
  probe.total === list.length && (!probe.newest || list.some((x) => x.id === probe.newest));

/** Laufende Abfragen: Seiten, die dieselbe Liste brauchen, teilen sich eine */
const running = new Map<string, Promise<unknown>>();

/** null = nichts Neues */
async function refresh<K extends Kind>(kind: K, key: string, old: Stored<Lists[K]> | undefined): Promise<Lists[K][] | null> {
  const token = currentToken();
  const now = Date.now();
  if (old && now - old.at < FULL_EVERY_MS) {
    const probe = await probeList(kind).catch((e) => {
      if (e instanceof ApiError) return null; // Hub-Version kann das nicht: ganze Liste
      throw e;
    });
    if (probe && unchanged(old.value, probe)) {
      const latest = (await read<K>(key)) ?? old; // inzwischen kann ein Eintrag erneuert worden sein
      if (currentToken() === token) await write(key, { ...latest, checkedAt: now });
      return null;
    }
  }
  const value = await FULL[kind]();
  if (currentToken() === token) await write(key, { at: now, checkedAt: now, value });
  return value;
}

function shared<K extends Kind>(kind: K, key: string, old: Stored<Lists[K]> | undefined): Promise<Lists[K][] | null> {
  const id = `${key}|${currentToken()}`;
  let p = running.get(id) as Promise<Lists[K][] | null> | undefined;
  if (!p) {
    p = refresh(kind, key, old).finally(() => running.delete(id));
    running.set(id, p);
  }
  return p;
}

/** Gespeicherte Liste sofort; onUpdate bekommt sie noch einmal, wenn sich im Hub etwas geändert hat. */
export async function loadList<K extends Kind>(kind: K, onUpdate?: (list: Lists[K][]) => void): Promise<Lists[K][]> {
  const key = keyOf(kind);
  const hit = await read<K>(key);
  // Ohne gespeicherte Liste kommt immer eine ganze zurück
  if (!Array.isArray(hit?.value)) return (await shared(kind, key, undefined)) ?? [];
  if (Date.now() - hit.checkedAt > CHECK_EVERY_MS) {
    shared(kind, key, hit).then(
      (v) => v && onUpdate?.(v),
      () => {}, // offline: gespeicherter Stand bleibt
    );
  }
  return hit.value;
}

/** Ein Eintrag: sofort aus der Liste, falls bekannt, und in jedem Fall frisch aus dem Hub. */
async function loadItem<K extends "assemblies" | "projects">(kind: K, id: string, get: (id: string) => Promise<Lists[K]>, onUpdate?: (item: Lists[K]) => void): Promise<Lists[K]> {
  const key = keyOf(kind);
  const token = currentToken();
  const known = (await read<K>(key))?.value?.find((x) => x.id === id);
  const fresh = get(id).then(async (item) => {
    const stored = await read<K>(key);
    if (stored && currentToken() === token && stored.value.some((x) => x.id === id)) {
      await write(key, { ...stored, value: stored.value.map((x) => (x.id === id ? item : x)) });
    }
    return item;
  });
  if (!known) return fresh;
  fresh.then(
    (item) => onUpdate?.(item),
    () => {},
  );
  return known;
}

export const loadAssembly = (id: string, onUpdate?: (a: Assembly) => void) => loadItem("assemblies", id, getAssembly, onUpdate);
export const loadProject = (id: string, onUpdate?: (p: Project) => void) => loadItem("projects", id, getProject, onUpdate);

/** Anderes Konto kann anderes sehen */
export async function forgetLists(eventId: string): Promise<void> {
  await Promise.all((Object.keys(FULL) as Kind[]).map((kind) => idbDelete("cache", keyOf(kind, eventId)).catch(() => {})));
}
