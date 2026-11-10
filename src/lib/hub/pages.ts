/**
 * Wiki des Hubs („Static Pages“) nativ lesen.
 *
 * Eine API dafür gibt es nicht. Öffentliche Wiki-Seiten liefert der Hub aber ohne Anmeldung
 * (plainui/views/static_pages.py), deshalb lädt die App sie als HTML, nimmt nur den Inhalt
 * (article.hub-text in static_page.html.j2) und bereinigt ihn (sanitize in wiki.ts).
 * Gelesene Seiten bleiben offline verfügbar (IndexedDB).
 *
 * Nicht möglich ohne Hub-Sitzung: Seiten nur für Ticket-Inhaber („conf“) oder Teams,
 * Bearbeiten, Verlauf – dafür führt die App in den Hub.
 */
import type { EventConfig } from "$lib/config/events";
import { cachedResource, idbDelete, idbGet, idbSet } from "$lib/storage/idb";
import { fetchHubDoc } from "./fetch";
import { linkTarget, sanitize } from "./wiki";

export type WikiPage =
  | { status: "ok"; title: string; html: string; url: string }
  /** Seite gibt es nicht */
  | { status: "missing"; url: string }
  /** nur mit Anmeldung/Ticket/Team sichtbar */
  | { status: "private"; url: string };

export interface WikiIndexEntry {
  title: string;
  /** Pfad unter wiki/, z. B. ["venue"] oder ["team", "seite"] */
  path: string[];
}
export interface WikiIndexGroup {
  /** "" = allgemeine Seiten, sonst Namensraum */
  namespace: string;
  pages: WikiIndexEntry[];
}

/** Seiten sind nach dieser Zeit „alt“ und werden beim Öffnen im Hintergrund neu geladen */
const PAGE_MAX_AGE_MS = 10 * 60 * 1000;
const INDEX_MAX_AGE_MS = 30 * 60 * 1000;

const cleanPath = (path: string[]) => path.map((p) => p.trim()).filter(Boolean);

/** Adresse einer Wiki-Seite im Hub; sub = edit | history | source */
export function wikiUrl(ev: Pick<EventConfig, "hubBase">, lang: string, path: string[], sub?: "edit" | "history" | "source"): string {
  const parts = cleanPath(path).map(encodeURIComponent);
  return `${ev.hubBase}/${lang}/wiki/${parts.join("/")}${parts.length ? "/" : ""}${sub ? sub + "/" : ""}`;
}

/** Seite aus dem HTML einer Hub-Wiki-Seite lesen (rein, testbar). */
export function parseWikiPage(doc: Document, url: string, ev: Pick<EventConfig, "hubBase">, fallbackTitle: string): WikiPage {
  const article = doc.querySelector("article.hub-text");
  if (!article) {
    // static_page.html.j2: „This Page is private“ (danger) bzw. „does not exist“ (warning/info)
    return { status: doc.querySelector("#content .hub-alert--danger, main .hub-alert--danger") ? "private" : "missing", url };
  }
  const heading = doc.querySelector("h1.hub-head-page")?.textContent?.trim() ?? "";
  const title = heading.replace(/^Wiki:\s*/, "") || fallbackTitle;
  sanitize(article, url, ev);
  return { status: "ok", title, html: article.innerHTML.trim(), url };
}

export async function fetchWikiPage(ev: EventConfig, lang: string, path: string[]): Promise<WikiPage> {
  const url = wikiUrl(ev, lang, path);
  const res = await fetchHubDoc(url);
  if (res.status === "private") return { status: "private", url };
  if (res.status === "http") {
    if (res.code === 404) return { status: "missing", url };
    if (res.code === 401 || res.code === 403) return { status: "private", url };
    throw new Error(`HTTP ${res.code}`);
  }
  return parseWikiPage(res.doc, res.url, ev, path[path.length - 1] ?? "Wiki");
}

/**
 * Seite laden: gespeicherte Fassung sofort, im Hintergrund neu laden, wenn sie alt ist
 * (onUpdate bekommt die neue Fassung). Ohne Netz bleibt die gespeicherte Fassung.
 * Nur lesbare Seiten werden gespeichert.
 */
export async function loadWikiPage(ev: EventConfig, lang: string, path: string[], onUpdate?: (page: WikiPage) => void): Promise<WikiPage> {
  const key = `${ev.id}:wiki:${lang}:${cleanPath(path).join("/")}`;
  type Ok = Extract<WikiPage, { status: "ok" }>;
  let hit: { at: number; value: Ok } | undefined;
  try {
    hit = await idbGet<{ at: number; value: Ok }>("cache", key);
  } catch {
    /* kein Speicher */
  }
  const refresh = async () => {
    const page = await fetchWikiPage(ev, lang, path);
    if (page.status === "ok") await idbSet("cache", key, { at: Date.now(), value: page }).catch(() => {});
    else await idbDelete("cache", key).catch(() => {});
    return page;
  };
  if (hit?.value?.status === "ok") {
    if (Date.now() - hit.at > PAGE_MAX_AGE_MS) {
      refresh()
        .then((p) => onUpdate?.(p))
        .catch(() => {});
    }
    return hit.value;
  }
  return refresh();
}

/** Seitenliste aus wiki/list/ lesen (static_pages/list.html.j2): Links auf Wiki-Seiten, nach Namensraum. */
export function parseWikiIndex(doc: Document, url: string, ev: Pick<EventConfig, "hubBase">): WikiIndexGroup[] {
  const root = doc.querySelector("main") ?? doc.body;
  const groups = new Map<string, WikiIndexEntry[]>();
  const seen = new Set<string>();
  for (const a of root.querySelectorAll("a[href]")) {
    if (a.closest(".hub-main-navbar, .hub-top-nav, nav, footer")) continue;
    let abs: string;
    try {
      abs = new URL(a.getAttribute("href") ?? "", url).href;
    } catch {
      continue;
    }
    const target = linkTarget(abs, ev);
    if (target?.kind !== "app" || target.route[0] !== "wiki" || target.route[1] !== "p") continue;
    const path = target.route.slice(2);
    const id = path.join("/");
    const title = a.textContent?.trim();
    if (!title || seen.has(id)) continue;
    seen.add(id);
    const namespace = path.length > 1 ? path[0] : "";
    if (!groups.has(namespace)) groups.set(namespace, []);
    groups.get(namespace)!.push({ title, path });
  }
  return [...groups.entries()]
    .map(([namespace, pages]) => ({ namespace, pages }))
    .sort((a, b) => a.namespace.localeCompare(b.namespace));
}

/** Alle öffentlichen Wiki-Seiten (zwischengespeichert, offline nutzbar). */
export function loadWikiIndex(ev: EventConfig, lang: string, onUpdate?: (groups: WikiIndexGroup[]) => void): Promise<WikiIndexGroup[]> {
  return cachedResource(
    `${ev.id}:wiki-index:${lang}`,
    INDEX_MAX_AGE_MS,
    async () => {
      const url = wikiUrl(ev, lang, ["list"]);
      const res = await fetchHubDoc(url);
      if (res.status !== "ok" && res.status !== "unpublished") throw new Error(res.status === "http" ? `HTTP ${res.code}` : "nicht öffentlich");
      return parseWikiIndex(res.doc, res.url, ev);
    },
    onUpdate,
  );
}
