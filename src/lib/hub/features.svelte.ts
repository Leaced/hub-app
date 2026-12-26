/**
 * Welche Funktionen hat der Hub einer Veranstaltung (schon) freigeschaltet?
 * Das Menü zeigt nur Einträge, die es dort auch gibt.
 *
 * Zwei Quellen:
 *  - Hub-Funktionen (core/choices/feature.py: static_pages, bulletin_board, exchanges, …):
 *    <hub>/<lang>/feature/<slug>/ leitet weiter, wenn die Funktion verfügbar ist
 *    (plainui/views/feature.py), sonst kommt eine Infoseite (200) bzw. ein Fehler (500).
 *  - Inhalte über die API: gibt es Assemblies, Projekte, Räume, Badges, Events?
 *
 * Unklar (offline, ältere Hub-Version ohne /feature/) zählt als vorhanden – lieber ein
 * Eintrag zu viel als einer, der fehlt.
 */
import { countOf } from "$lib/api/hub";
import type { EventConfig } from "$lib/config/events";
import { httpFetch, withTimeout } from "$lib/core/net";
import { loadConferenceRecordings, loadLiveConference } from "$lib/media/media";
import { cachedResource, idbSet } from "$lib/storage/idb";

const MAX_AGE_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 8000;

/** Hub-Funktionen laut core/choices/feature.py */
export const HUB_FEATURES = ["static_pages", "bulletin_board", "exchanges"] as const;

/** Menüeintrag (Modul-ID) → benötigte Funktionen. Nicht aufgeführte Einträge sind immer da. */
export const MODULE_REQUIREMENTS: Record<string, string[]> = {
  wiki: ["static_pages"],
  "wiki-history": ["static_pages"],
  venue: ["static_pages"],
  board: ["bulletin_board"],
  exchanges: ["exchanges"],
  // Assemblies stehen im Hub-Menü, auch solange es noch keine gibt
  projects: ["data:projects"],
  rooms: ["data:rooms"],
  "badges-all": ["data:badges"],
  badges: ["data:badges"],
  schedule: ["data:schedule"],
  "events-now": ["data:schedule"],
  "my-schedule": ["data:schedule"],
  sos: ["data:sos"],
  streams: ["data:streams"],
  lightning: ["data:lightning"],
};

export interface FeatureFlags {
  checkedAt: number;
  /** Nur sichere Ergebnisse; fehlt ein Schlüssel, ist es unklar. */
  flags: Record<string, boolean>;
}

export const features = $state<{ eventId: string; checkedAt: number; flags: Record<string, boolean>; checking: boolean }>({
  eventId: "",
  checkedAt: 0,
  flags: {},
  checking: false,
});

/** Darf der Menüeintrag angezeigt werden? */
export function moduleAvailable(moduleId: string, eventId: string): boolean {
  const req = MODULE_REQUIREMENTS[moduleId];
  if (!req || features.eventId !== eventId) return true;
  return req.every((k) => features.flags[k] !== false);
}

/** Ergebnis der Weiterleitungs-Prüfung: true = verfügbar, false = nicht, undefined = unklar. */
export function interpretFeatureResponse(status: number, type?: string): boolean | undefined {
  if (type === "opaqueredirect" || (status >= 300 && status < 400)) return true;
  if (status === 200 || status === 500) return false;
  return undefined;
}

async function probeHubFeature(ev: EventConfig, lang: string, slug: string): Promise<boolean | undefined> {
  const url = `${ev.hubBase}/${lang}/feature/${slug}/`;
  try {
    // Weiterleitung nicht verfolgen: maxRedirections für das HTTP-Plugin, redirect für den Browser
    const res = await httpFetch(url, { timeoutMs: TIMEOUT_MS, maxRedirections: 0, redirect: "manual" });
    return interpretFeatureResponse(res.status, res.type);
  } catch {
    return undefined;
  }
}

async function scheduleJsonExists(ev: EventConfig): Promise<boolean | undefined> {
  const urls = [...new Set([ev.scheduleUrl, `${ev.apiBase}/schedule.json`].filter(Boolean) as string[])];
  let sure = true;
  for (const url of urls) {
    try {
      const res = await httpFetch(url, { method: "HEAD", timeoutMs: TIMEOUT_MS });
      if (res.ok) return true;
    } catch {
      sure = false;
    }
  }
  return sure ? false : undefined;
}

const count = (ev: EventConfig, path: string, query?: Record<string, string>) =>
  withTimeout(countOf(path, query, { apiBase: ev.apiBase, apiV2Prefix: ev.apiV2Prefix }), TIMEOUT_MS).then(
    (n) => n > 0,
    () => undefined,
  );

/** Livestreams oder Aufzeichnungen? Eine unbekannte Konferenz (404) heißt: noch keine Aufzeichnungen. */
async function streamsExist(ev: EventConfig): Promise<boolean | undefined> {
  const [live, rec] = await Promise.allSettled([loadLiveConference(ev.id), loadConferenceRecordings(ev.id)]);
  if ((live.status === "fulfilled" && live.value?.rooms.length) || (rec.status === "fulfilled" && rec.value.length)) return true;
  return live.status === "fulfilled" ? false : undefined;
}

/** Alles prüfen (parallel). Wirft nie. */
export async function detectFeatures(ev: EventConfig, lang: string): Promise<FeatureFlags> {
  const checks: [string, Promise<boolean | undefined>][] = [
    ...HUB_FEATURES.map((f) => [f, probeHubFeature(ev, lang, f)] as [string, Promise<boolean | undefined>]),
    ["data:assemblies", count(ev, "/assemblies/")],
    ["data:projects", count(ev, "/projects/")],
    ["data:rooms", count(ev, "/rooms/")],
    ["data:badges", count(ev, "/badges/")],
    ["data:events", count(ev, "/events/")],
    ["data:sos", count(ev, "/events/", { kind: "sos" })],
    ["data:lightning", count(ev, "/events/", { kind: "lightning" })],
    ["data:schedulejson", scheduleJsonExists(ev)],
    ["data:streams", streamsExist(ev)],
  ];
  const flags: Record<string, boolean> = {};
  await Promise.all(
    checks.map(async ([k, p]) => {
      const v = await p;
      if (v !== undefined) flags[k] = v;
    }),
  );
  // Fahrplan gibt es, wenn schedule.json oder Hub-Events da sind
  if (flags["data:events"] || flags["data:schedulejson"]) flags["data:schedule"] = true;
  else if (flags["data:events"] === false && flags["data:schedulejson"] === false) flags["data:schedule"] = false;
  return { checkedAt: Date.now(), flags };
}

/** Gespeicherte Prüfung sofort übernehmen, stündlich neu prüfen. */
export async function loadFeatures(ev: EventConfig, lang: string, force = false): Promise<void> {
  const apply = (v: FeatureFlags) => {
    features.eventId = ev.id;
    features.checkedAt = v.checkedAt;
    features.flags = v.flags;
  };
  if (features.eventId !== ev.id) {
    features.eventId = ev.id;
    features.flags = {};
    features.checkedAt = 0;
  }
  features.checking = true;
  try {
    if (force) {
      const v = await detectFeatures(ev, lang);
      await idbSet("cache", `${ev.id}:features`, { at: Date.now(), value: v }).catch(() => {});
      if (features.eventId === ev.id) apply(v);
    } else {
      const v = await cachedResource(`${ev.id}:features`, MAX_AGE_MS, () => detectFeatures(ev, lang), (v) => features.eventId === ev.id && apply(v));
      if (features.eventId === ev.id) apply(v);
    }
  } finally {
    features.checking = false;
  }
}
