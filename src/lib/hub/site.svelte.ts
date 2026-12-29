/**
 * Startseite und Seitenmenü des Hubs, so wie der Hub sie selbst zeigt.
 *
 * Für beides gibt es keine API. Jede Hub-Seite (plainui/base.html.j2) enthält aber das
 * Seitenmenü (components/nav.html.j2 → Conference.get_navigation_tree(): sichtbare
 * Menüpunkte, für alle gleich, unabhängig von der Anmeldung). Die App lädt deshalb die
 * Startseite des Hubs als HTML (ohne Anmeldung) und liest daraus:
 *  - das Menü (Kategorien und Einträge) → die App zeigt genau das, was der Hub anbietet
 *  - die Bausteine der Startseite (Streams, Texte, nächste Vorträge) in ihrer Reihenfolge → „Willkommen“
 * Zwischengespeichert pro Veranstaltung und Sprache (offline nutzbar). Neu geladen wird beim
 * Start und wenn die App wieder in den Vordergrund kommt, sofern der Stand älter als eine
 * Stunde ist (App.svelte). Ist das Menü nicht lesbar, bleibt das zuletzt gelesene.
 */
import type { EventConfig } from "$lib/config/events";
import { cachedResource, idbGet, idbSet } from "$lib/storage/idb";
import { fetchHubDoc, pageContent, type HubDoc } from "./fetch";
import { sanitize } from "./wiki";

export interface HubNavItem {
  category: string;
  label: string;
  title: string;
  icon: string;
  /** absolute Adresse */
  url: string;
}

/**
 * Baustein der Startseite (index.html.j2 und die Widgets unter core/widget_pages). Streams und Vorträge
 * nennt der Hub nur; Aktuelles dazu (was läuft gerade?) nimmt die App aus dem Fahrplan.
 */
export type HomeBlock =
  | { type: "html"; html: string }
  | { type: "streams"; rooms: { slug: string; name: string }[] }
  | { type: "events"; title: string; slugs: string[] };

export interface HubSite {
  /** Startseite, null = nicht öffentlich/nicht gefunden */
  content: HomeBlock[] | null;
  /** Menü des Hubs, null = nicht gefunden (dann eingebautes Menü) */
  nav: HubNavItem[] | null;
  /**
   * Ist die Veranstaltung im Hub schon veröffentlicht? false = der Hub leitet Seiten wie
   * Profile oder Assemblies noch auf „Kommt bald“ um. null = unbekannt.
   */
  published: boolean | null;
  /** Design, das der Hub ohne Anmeldung zeigt (ID wie 40c3-proportional), "" = unbekannt */
  theme: string;
  /** Wann das Menü zuletzt aus dem Hub gelesen wurde (ms), 0 = noch nie */
  navAt: number;
}

/** Veranstaltung im Hub noch nicht veröffentlicht? (nur wenn sicher bekannt) */
export function hubUnpublished(eventId: string, lang: string): boolean {
  return hubSite.key === `${eventId}:${lang}` && hubSite.site?.published === false;
}

export const hubSite = $state<{ key: string; site: HubSite | null; loading: boolean }>({ key: "", site: null, loading: false });

const MAX_AGE_MS = 60 * 60 * 1000;

/**
 * Menü aus dem HTML einer Hub-Seite lesen. Bevorzugt über die Klassen aus nav.html.j2; heißen
 * die einmal anders, über den Aufbau: Listen mit Links, davor jeweils der Name der Kategorie.
 */
export function parseNav(doc: Document, base: string): HubNavItem[] | null {
  const root = doc.querySelector(".hub-main-navbar-items") ?? doc.querySelector("#hub-main-navbar, .hub-main-navbar");
  if (!root) return null;
  const byClass = [...root.querySelectorAll(".hub-main-navbar__category, a.hub-main-navbar__item")];
  const nodes = byClass.some((el) => el.tagName === "A")
    ? byClass
    : [...root.querySelectorAll("ul, ol")].flatMap((list) => {
        const head = list.previousElementSibling;
        // Kacheln und Klappmenüs (Design, Sprache …) haben keinen reinen Text als Kopf
        if (!head || head.matches("a, button, ul, ol, form, input") || head.querySelector("a, button, input")) return [];
        return [head, ...list.querySelectorAll("a[href]")];
      });
  const items: HubNavItem[] = [];
  let category = "";
  for (const el of nodes) {
    if (el.tagName !== "A") {
      category = el.textContent?.trim() ?? "";
      continue;
    }
    const href = el.getAttribute("href");
    if (!href) continue;
    let url: string;
    try {
      url = new URL(href, base).href;
    } catch {
      continue;
    }
    const icon = [...(el.querySelector("i")?.classList ?? [])].find((c) => c.startsWith("bi-") && c !== "bi")?.slice(3) ?? "link-45deg";
    items.push({
      category,
      label: el.querySelector("span")?.textContent?.trim() || el.textContent?.trim() || "",
      title: el.getAttribute("title") ?? "",
      icon: /^[a-z0-9-]{1,40}$/.test(icon) ? icon : "link-45deg",
      url,
    });
  }
  return items.length ? items : null;
}

/** <link href="…/plainui/themes/40c3-proportional.css"> (base.html.j2), auch mit Prüfsumme im Namen */
function hubTheme(doc: Document): string {
  const css = doc.querySelector('link[href*="/plainui/themes/"]')?.getAttribute("href") ?? "";
  return css.match(/\/themes\/([a-z0-9-]+)(?:\.[0-9a-f]+)?\.css/)?.[1] ?? "";
}

/** Inhalt der Startseite: Widget-Seite (.hub-vlayout) oder Wiki-Inhalt (article.hub-text). */
function extractContent(doc: Document, base: string, ev: EventConfig, published: boolean): HomeBlock[] | null {
  const root =
    doc.querySelector("main .hub-vlayout, .hub-vlayout") ?? doc.querySelector("article.hub-text") ?? (published ? pageContent(doc) : null);
  if (!root) return null;
  const blocks = homeBlocks(root, base, ev);
  return blocks.length ? blocks : null;
}

const STREAM = ".hub_voc_player, .hub-index-stream__name";
const EVENT = "a.hub-event__name";
const lastPart = (href: string | null) => {
  try {
    return decodeURIComponent(href?.split(/[?#]/)[0].split("/").filter(Boolean).pop() ?? "");
  } catch {
    return "";
  }
};

/** Startseite in Bausteine zerlegen; Unbekanntes bleibt als bereinigter Text erhalten. */
export function homeBlocks(root: Element, base: string, ev: Pick<EventConfig, "hubBase">): HomeBlock[] {
  const text = (el: Element | null) => el?.textContent?.replace(/\s+/g, " ").trim() ?? "";
  if (root.matches(".hub-hlayout") && root.querySelector(STREAM)) {
    const rooms = [...root.querySelectorAll('a[href*="/room/"]')].map((a) => ({ slug: lastPart(a.getAttribute("href")), name: text(a) })).filter((r) => r.slug);
    return rooms.length ? [{ type: "streams", rooms }] : [];
  }
  if (root.matches(".hub-widget") && root.querySelector(EVENT)) {
    const slugs = [...root.querySelectorAll(EVENT)].map((a) => lastPart(a.getAttribute("href"))).filter(Boolean);
    return [{ type: "events", title: text(root.querySelector(".hub-section-title")), slugs }];
  }
  // Zeilen und Spalten auflösen: Im Hub ist jeder Baustein eine eigene Karte
  if (root.querySelector(`${STREAM}, ${EVENT}`) || root.matches(".hub-row, .hub-vlayout")) return [...root.children].flatMap((el) => homeBlocks(el, base, ev));
  const copy = root.cloneNode(true) as Element;
  sanitize(copy, base, ev);
  return text(copy) || copy.querySelector("img") ? [{ type: "html", html: copy.innerHTML.trim() }] : [];
}

export async function fetchHubSite(ev: EventConfig, lang: string): Promise<HubSite> {
  const site: HubSite = { content: null, nav: null, published: null, theme: "", navAt: 0 };
  let reached = false;
  let lastError: unknown = null;
  // Startseite (index), Einstieg (landing → index), Wiki-Startseite als Rückfall
  for (const path of ["index/", "", "wiki/hub/start/"]) {
    let page: HubDoc;
    try {
      page = await fetchHubDoc(`${ev.hubBase}/${lang}/${path}`);
      reached = true;
    } catch (e) {
      lastError = e;
      continue;
    }
    if (page.status !== "ok" && page.status !== "unpublished") continue;
    if (path === "index/") site.published = page.status === "ok";
    site.theme ||= hubTheme(page.doc);
    if (!site.nav) {
      site.nav = parseNav(page.doc, page.url);
      if (site.nav) site.navAt = Date.now();
    }
    site.content ??= extractContent(page.doc, page.url, ev, page.status === "ok");
    if (site.nav && site.content) break;
  }
  // Hub gar nicht erreichbar → nichts zwischenspeichern (später erneut versuchen)
  if (!reached) throw lastError ?? new Error("Hub nicht erreichbar");
  return site;
}

/** Laden: Speicher sofort, Netz bei altem Stand oder auf Wunsch (force). Wirft nie. */
export async function loadHubSite(ev: EventConfig, lang: string, force = false): Promise<void> {
  const key = `${ev.id}:${lang}`;
  // v3: Inhalt in Bausteinen, ältere Stände passen nicht mehr
  const cacheKey = `${ev.id}:site-v3-${lang}`;
  if (hubSite.key !== key) {
    hubSite.key = key;
    hubSite.site = null;
  }
  const apply = (v: HubSite) => {
    if (hubSite.key === key) hubSite.site = v;
  };
  const load = async (): Promise<HubSite> => {
    const site = await fetchHubSite(ev, lang);
    if (site.nav) return site;
    const old = await idbGet<{ value: HubSite }>("cache", cacheKey).catch(() => undefined);
    return { ...site, nav: old?.value.nav ?? null, navAt: old?.value.navAt ?? 0 };
  };
  hubSite.loading = true;
  try {
    if (force) {
      const value = await load();
      await idbSet("cache", cacheKey, { at: Date.now(), value }).catch(() => {});
      apply(value);
    } else {
      apply(await cachedResource(cacheKey, MAX_AGE_MS, load, apply));
    }
  } catch {
    /* offline und nichts gespeichert → eingebautes Menü */
  } finally {
    hubSite.loading = false;
  }
}
