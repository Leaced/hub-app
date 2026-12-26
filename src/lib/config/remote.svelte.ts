/**
 * Nachladbare Konfiguration: Veranstaltungen und Menüeinträge (Hub-Webseiten).
 *
 * Reihenfolge beim Start:
 *   1. eingebaute Werte (events.ts, modules/index.ts) – App funktioniert immer
 *   2. zuletzt erfolgreich geladene Konfiguration aus dem Speicher (offline)
 *   3. im Hintergrund: aktuelle Datei aus dem Repo (config/remote.json)
 *
 * Designs und native Seiten sind bewusst NICHT nachladbar. Menüeinträge können nur
 * Pfade innerhalb des Hubs der jeweiligen Veranstaltung öffnen, Veranstaltungen nur
 * https-Adressen unter *.ccc.de nutzen. Alles andere wird verworfen.
 */
import { httpRead, isCccHost } from "$lib/core/net";
import { isTauri } from "$lib/core/platform";
import { SECTIONS, type SectionId } from "$lib/core/modules";
import type { EventConfig } from "./events";

export const REMOTE_CONFIG_URL = "https://raw.githubusercontent.com/Leaced/hub-app/main/config/remote.json";
const STORE_KEY = "remoteConfig";
const TIMEOUT_MS = 6000;

export interface RemoteMenuEntry {
  id: string;
  title: { de: string; en: string };
  icon: string;
  /** Pfad relativ zur Hub-Basis-URL, z. B. "board/" */
  path: string;
  section?: SectionId;
  order?: number;
  /** Sprachpräfix (/de/, /en/) voranstellen? Standard: ja */
  localized?: boolean;
  /** Nur bei diesen Veranstaltungen zeigen (IDs). Leer = immer. */
  events?: string[];
  /** Eingebauten Eintrag mit gleicher ID ausblenden. */
  hidden?: boolean;
}

export interface RemoteConfig {
  version: 1;
  /** Standard-Veranstaltung für "Automatisch". */
  defaultEvent?: string;
  events: EventConfig[];
  menu: RemoteMenuEntry[];
}

export const remote = $state<{ config: RemoteConfig | null; source: "builtin" | "cache" | "network"; updatedAt: string | null }>({
  config: null,
  source: "builtin",
  updatedAt: null,
});

// --- Validierung ----------------------------------------------------------------

const ID_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
const ICON_RE = /^[a-z0-9-]{1,40}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isText(v: unknown): v is { de: string; en: string } {
  return !!v && typeof v === "object" && typeof (v as any).de === "string" && typeof (v as any).en === "string";
}

export function safeHttpsCccUrl(v: unknown): string | null {
  if (typeof v !== "string") return null;
  try {
    const u = new URL(v);
    const h = u.hostname;
    if (u.protocol !== "https:" || !isCccHost(h) || u.username || u.password) return null;
    return v.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function safeC3navUrl(v: unknown): string | null {
  return typeof v === "string" && /^https:\/\/[a-z0-9-]+\.c3nav\.de\/*$/.test(v) ? v.replace(/\/+$/, "") : null;
}

function safePath(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 200) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith("//") || v.includes("..") || v.includes("\\")) return null;
  return v.replace(/^\/+/, "");
}

function parseEvent(raw: any): EventConfig | null {
  if (!raw || typeof raw !== "object" || !ID_RE.test(raw.id ?? "")) return null;
  const hubBase = safeHttpsCccUrl(raw.hubBase);
  const apiBase = safeHttpsCccUrl(raw.apiBase);
  if (!hubBase || !apiBase || typeof raw.name !== "string") return null;
  if (!DATE_RE.test(raw.start ?? "") || !DATE_RE.test(raw.end ?? "")) return null;
  const prefix = typeof raw.apiV2Prefix === "string" && /^(\/[a-z0-9]+)?$/.test(raw.apiV2Prefix) ? raw.apiV2Prefix : "";
  return {
    id: raw.id,
    name: raw.name.slice(0, 40),
    motto: typeof raw.motto === "string" ? raw.motto.slice(0, 80) : undefined,
    hubBase,
    apiBase,
    apiV2Prefix: prefix,
    scheduleUrl: safeHttpsCccUrl(raw.scheduleUrl) ?? undefined,
    backofficeBase: safeHttpsCccUrl(raw.backofficeBase) ?? undefined,
    c3navBase: safeC3navUrl(raw.c3navBase) ?? undefined,
    authBase: safeHttpsCccUrl(raw.authBase) ?? undefined,
    defaultTheme: typeof raw.defaultTheme === "string" && ID_RE.test(raw.defaultTheme) ? raw.defaultTheme : "hub-dark",
    start: raw.start,
    end: raw.end,
  };
}

function parseMenu(raw: any): RemoteMenuEntry | null {
  if (!raw || typeof raw !== "object" || !ID_RE.test(raw.id ?? "")) return null;
  if (raw.hidden === true) return { id: raw.id, hidden: true, title: { de: "", en: "" }, icon: "", path: "" };
  const path = safePath(raw.path);
  if (path === null || !isText(raw.title) || !ICON_RE.test(raw.icon ?? "")) return null;
  const section = SECTIONS.some((s) => s.id === raw.section) ? (raw.section as SectionId) : undefined;
  return {
    id: raw.id,
    title: { de: raw.title.de.slice(0, 40), en: raw.title.en.slice(0, 40) },
    icon: raw.icon,
    path,
    section,
    order: typeof raw.order === "number" ? raw.order : undefined,
    localized: raw.localized !== false,
    events: Array.isArray(raw.events) ? raw.events.filter((e: unknown) => typeof e === "string") : undefined,
  };
}

export function parseRemoteConfig(raw: unknown): RemoteConfig | null {
  const r = raw as any;
  if (!r || typeof r !== "object" || r.version !== 1) return null;
  const events = (Array.isArray(r.events) ? r.events : []).map(parseEvent).filter(Boolean) as EventConfig[];
  const menu = (Array.isArray(r.menu) ? r.menu : []).map(parseMenu).filter(Boolean) as RemoteMenuEntry[];
  return {
    version: 1,
    defaultEvent: typeof r.defaultEvent === "string" && ID_RE.test(r.defaultEvent) ? r.defaultEvent : undefined,
    events,
    menu,
  };
}

// --- Laden ----------------------------------------------------------------------

type StoreLike = { get<T>(k: string): Promise<T | undefined>; set(k: string, v: unknown): Promise<void>; save(): Promise<void> };

async function getStore(): Promise<StoreLike | null> {
  if (!isTauri()) return null;
  const { load } = await import("@tauri-apps/plugin-store");
  return (await load("remote.json", { defaults: {}, autoSave: false })) as unknown as StoreLike;
}

/** Lädt die zwischengespeicherte Konfiguration (schnell, offline). */
export async function loadCachedRemoteConfig(): Promise<void> {
  try {
    let cached: { config: unknown; at: string } | undefined;
    const store = await getStore();
    if (store) cached = await store.get(STORE_KEY);
    else cached = JSON.parse(localStorage.getItem("hub-companion-" + STORE_KEY) ?? "null") ?? undefined;
    const cfg = cached && parseRemoteConfig(cached.config);
    if (cfg) {
      remote.config = cfg;
      remote.source = "cache";
      remote.updatedAt = cached!.at;
    }
  } catch {
    /* Cache kaputt → ignorieren */
  }
}

/** Holt die aktuelle Konfiguration aus dem Netz. Fehler werden still ignoriert. */
export async function refreshRemoteConfig(): Promise<boolean> {
  try {
    const raw = await httpRead(REMOTE_CONFIG_URL, { timeoutMs: TIMEOUT_MS, headers: { Accept: "application/json" } }, (res) =>
      res.ok ? res.json() : null,
    );
    if (raw === null) return false;
    const cfg = parseRemoteConfig(raw);
    if (!cfg) return false;
    const at = new Date().toISOString();
    remote.config = cfg;
    remote.source = "network";
    remote.updatedAt = at;
    const store = await getStore();
    if (store) {
      await store.set(STORE_KEY, { config: raw, at });
      await store.save();
    } else {
      localStorage.setItem("hub-companion-" + STORE_KEY, JSON.stringify({ config: raw, at }));
    }
    return true;
  } catch {
    return false;
  }
}

