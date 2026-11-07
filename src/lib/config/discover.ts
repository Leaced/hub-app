/**
 * Weitere Hub-Instanzen finden (Easterhegg, Camp, …).
 *
 * Eine zentrale Liste aller Hubs gibt es nicht. Deshalb:
 *  - Hub-Adresse eingeben → API-Adresse ableiten (Muster der CCC-Hubs:
 *    https://events.ccc.de/<pfad>/hub ↔ https://api.events.ccc.de/<pfad>) und über
 *    /conference/ prüfen (API v2 direkt unter der Wurzel oder unter /v2).
 *  - „Suchen“: bekannte Muster (congress/camp/easterhegg, Vorjahr bis nächstes Jahr) abfragen.
 * Nur https unter *.ccc.de – mehr erlaubt auch das HTTP-Plugin nicht (capabilities/default.json).
 */
import { apiV2 } from "$lib/api/client";
import type { Conference } from "$lib/api/types";
import type { EventConfig } from "./events";

export interface HubCandidate {
  hubBase: string;
  apiBase: string;
}

const TIMEOUT_MS = 8000;
const ID_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;

function isCccHost(h: string): boolean {
  return h === "ccc.de" || h.endsWith(".ccc.de");
}

/** Hub- und API-Adresse aus einer eingegebenen Adresse (Hub-Seite oder API) ableiten. */
export function deriveFromUrl(input: string): HubCandidate | null {
  let raw = input.trim();
  if (!raw) return null;
  if (!/^[a-z]+:\/\//i.test(raw)) raw = "https://" + raw;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || !isCccHost(u.hostname)) return null;
  const segs = u.pathname.split("/").filter(Boolean);

  if (u.hostname.startsWith("api.")) {
    // API-Adresse: alles ab v2/conference/schedule.json abschneiden
    const cut = segs.findIndex((s) => s === "v2" || s === "conference" || s.endsWith(".json"));
    const prefix = (cut >= 0 ? segs.slice(0, cut) : segs).join("/");
    const webHost = u.hostname.slice(4);
    return {
      apiBase: `https://${u.hostname}${prefix ? "/" + prefix : ""}`,
      hubBase: `https://${webHost}${prefix ? "/" + prefix : ""}/hub`,
    };
  }

  const hubIdx = segs.indexOf("hub");
  const prefixSegs = hubIdx >= 0 ? segs.slice(0, hubIdx) : segs;
  const prefix = prefixSegs.join("/");
  return {
    hubBase: `https://${u.hostname}${prefix ? "/" + prefix : ""}/hub`,
    apiBase: `https://api.${u.hostname}${prefix ? "/" + prefix : ""}`,
  };
}

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error("Zeitüberschreitung")), TIMEOUT_MS))]);
}

function slugToId(slug: string, fallback: string): string {
  const id = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return ID_RE.test(id) ? id : fallback;
}

const dateOnly = (v: string | null | undefined, fallback: string) => (v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : fallback);

/** Prüft eine Hub-Instanz über /conference/ und baut daraus eine Veranstaltung. */
export async function probe(c: HubCandidate): Promise<EventConfig> {
  let last: unknown = new Error("nicht gefunden");
  for (const prefix of ["", "/v2"]) {
    try {
      const res = await withTimeout(
        apiV2<{ data: Conference }>("/conference/", { auth: false, base: { apiBase: c.apiBase, apiV2Prefix: prefix } }),
      );
      const conf = res?.data;
      if (!conf || typeof conf.name !== "string") throw new Error("keine Veranstaltung");
      const year = new Date().getFullYear().toString();
      const start = dateOnly(conf.start, `${year}-01-01`);
      return {
        id: slugToId(conf.slug || conf.name, "hub-" + Math.abs(hash(c.hubBase)).toString(36)),
        name: conf.name,
        hubBase: c.hubBase,
        apiBase: c.apiBase,
        apiV2Prefix: prefix,
        defaultTheme: "hub-dark",
        start,
        end: dateOnly(conf.end, start),
      };
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

/** Bekannte Adressmuster der CCC-Hubs. */
export function scanCandidates(now = new Date()): HubCandidate[] {
  const y = now.getFullYear();
  const out: HubCandidate[] = [];
  for (const kind of ["congress", "camp", "easterhegg"]) {
    for (const year of [y + 1, y, y - 1]) {
      const c = deriveFromUrl(`https://events.ccc.de/${kind}/${year}/hub`);
      if (c) out.push(c);
    }
  }
  return out;
}

/** Fragt alle Muster parallel ab und liefert gefundene, noch unbekannte Veranstaltungen. */
export async function scanForEvents(known: EventConfig[]): Promise<EventConfig[]> {
  const knownBases = new Set(known.map((e) => e.hubBase.replace(/\/+$/, "")));
  const candidates = scanCandidates().filter((c) => !knownBases.has(c.hubBase));
  const results = await Promise.allSettled(candidates.map(probe));
  return results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
}
