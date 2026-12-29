/**
 * Favoriten aus anderen Fahrplan-Apps erkennen und Einträgen des Fahrplans zuordnen (rein, testbar).
 *
 * EventFahrplan (https://github.com/EventFahrplan/EventFahrplan), Favoriten → Teilen:
 *  - „als JSON“ (sharing/JsonSessionFormat.kt): {"lectures":[{"lecture_id","title","starts_at","url",…}]}
 *    lecture_id ist die GUID aus dem Fahrplan, dieselbe wie im Hub
 *    Enthält alle Beschreibungen und geht als ein Intent hinaus: Bei vielen Favoriten vermutlich
 *    zu groß für Android, dann passiert dort nichts. Deshalb empfiehlt die Anleitung den Text.
 *  - „als Text“ (sharing/SimpleSessionFormat.kt): Titel, Datum, Link; Einträge getrennt durch „---“.
 *    Der Slug im Hub-Link ist eindeutig, auch bei mehrfach angebotenen Workshops mit gleichem Titel.
 */
import type { Session } from "./types";

export interface ImportEntry {
  id: string;
  title: string;
  url: string;
  /** ms, NaN = unbekannt */
  startMs: number;
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
/** Mehr hat niemand als Favorit; schützt vor riesigen fremden Dateien */
const MAX_ENTRIES = 2000;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");

function fromJson(raw: unknown): ImportEntry[] | null {
  const list = Array.isArray(raw) ? raw : (raw as { lectures?: unknown } | null)?.lectures;
  if (!Array.isArray(list)) return null;
  return list.slice(0, MAX_ENTRIES).flatMap((x): ImportEntry[] => {
    if (typeof x === "string") return [{ id: x.trim(), title: "", url: "", startMs: Number.NaN }];
    if (!x || typeof x !== "object") return [];
    const e = { id: str(x.lecture_id ?? x.guid), title: str(x.title), url: str(x.url), startMs: Date.parse(str(x.starts_at)) };
    return e.id || e.title || e.url ? [e] : [];
  });
}

function fromText(text: string): ImportEntry[] {
  return text
    .split(/^\s*-{3,}\s*$/m)
    .slice(0, MAX_ENTRIES)
    .flatMap((block): ImportEntry[] => {
      const lines = block.split("\n").map((l) => l.trim());
      const title = lines.find((l) => l && !/^https?:/i.test(l)) ?? "";
      const url = block.match(/https?:\/\/\S+/)?.[0] ?? "";
      // Ohne Link ist es beliebiger Text und kein Eintrag
      return url ? [{ id: "", title, url, startMs: Number.NaN }] : [];
    });
}

/** Einträge aus einer Datei oder geteiltem Text; leer = keine Favoriten erkannt. */
export function parseFavorites(text: string): ImportEntry[] {
  const clean = text.replace(/^\uFEFF/, "").trim();
  if (/^[[{]/.test(clean)) {
    try {
      return fromJson(JSON.parse(clean)) ?? [];
    } catch {
      return [];
    }
  }
  return fromText(clean);
}

const normTitle = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Letzter Teil der Adresse (Slug), ohne Query und Schrägstrich */
export function urlSlug(url: string): string {
  try {
    return decodeURIComponent(new URL(url).pathname.split("/").filter(Boolean).pop() ?? "").toLowerCase();
  } catch {
    return "";
  }
}

export interface ImportMatch {
  session: Session;
  /** Nur über den Titel zugeordnet (Kennung und Link unbekannt) */
  byTitle: boolean;
}
export interface ImportPreview {
  /** noch kein Favorit */
  fresh: ImportMatch[];
  /** schon Favorit */
  known: ImportMatch[];
  /** nicht im Fahrplan gefunden */
  missing: ImportEntry[];
}

export function matchFavorites(entries: ImportEntry[], sessions: Session[], favorites: ReadonlySet<string>): ImportPreview {
  const byId = new Map(sessions.map((s) => [s.guid.toLowerCase(), s]));
  const bySlug = new Map<string, Session>();
  const byTitle = new Map<string, Session[]>();
  for (const s of sessions) {
    const slug = urlSlug(s.url);
    if (slug) bySlug.set(slug, s);
    const t = normTitle(s.title);
    byTitle.set(t, [...(byTitle.get(t) ?? []), s]);
  }

  const find = (e: ImportEntry): ImportMatch | null => {
    const exact = byId.get(e.id.toLowerCase()) ?? byId.get(e.url.match(UUID)?.[0].toLowerCase() ?? "") ?? bySlug.get(urlSlug(e.url));
    if (exact) return { session: exact, byTitle: false };
    const same = e.title ? (byTitle.get(normTitle(e.title)) ?? []) : [];
    // Gleicher Titel mehrfach (z. B. tägliche Treffen): nur mit passender Startzeit eindeutig
    const hit = same.length === 1 ? same[0] : same.filter((s) => s.startMs === e.startMs)[0];
    return hit ? { session: hit, byTitle: true } : null;
  };

  const out: ImportPreview = { fresh: [], known: [], missing: [] };
  const seen = new Set<string>();
  for (const e of entries) {
    const m = find(e);
    if (!m) {
      out.missing.push(e);
      continue;
    }
    if (seen.has(m.session.guid)) continue;
    seen.add(m.session.guid);
    (favorites.has(m.session.guid) ? out.known : out.fresh).push(m);
  }
  const order = (a: ImportMatch, b: ImportMatch) => a.session.startMs - b.session.startMs;
  out.fresh.sort(order);
  out.known.sort(order);
  return out;
}
