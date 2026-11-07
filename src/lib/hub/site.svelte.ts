/**
 * Startseite und Seitenmenü des Hubs, so wie der Hub sie selbst zeigt.
 *
 * Für beides gibt es keine API. Jede Hub-Seite (plainui/base.html.j2) enthält aber das
 * Seitenmenü (components/nav.html.j2 → Conference.get_navigation_tree(): sichtbare
 * Menüpunkte, für alle gleich, unabhängig von der Anmeldung). Die App lädt deshalb die
 * Startseite des Hubs als HTML (ohne Anmeldung) und liest daraus:
 *  - das Menü (Kategorien und Einträge) → die App zeigt genau das, was der Hub anbietet
 *  - den Inhalt der Startseite (.hub-vlayout bzw. Wiki-Inhalt) → „Willkommen“
 * Zwischengespeichert pro Veranstaltung und Sprache (6 Stunden, offline nutzbar).
 */
import type { EventConfig } from "$lib/config/events";
import { isTauri } from "$lib/core/platform";
import { cachedResource } from "$lib/storage/idb";
import { sanitize } from "./wiki";

export interface HubNavItem {
  category: string;
  label: string;
  title: string;
  icon: string;
  /** absolute Adresse */
  url: string;
}

export interface HubSite {
  /** bereinigtes HTML der Startseite, null = nicht öffentlich/nicht gefunden */
  content: string | null;
  /** Menü des Hubs, null = nicht gefunden (dann eingebautes Menü) */
  nav: HubNavItem[] | null;
  /**
   * Ist die Veranstaltung im Hub schon veröffentlicht? false = der Hub leitet Seiten wie
   * Profile oder Assemblies noch auf „Kommt bald“ um. null = unbekannt.
   */
  published: boolean | null;
}

/** Veranstaltung im Hub noch nicht veröffentlicht? (nur wenn sicher bekannt) */
export function hubUnpublished(eventId: string, lang: string): boolean {
  return hubSite.key === `${eventId}:${lang}` && hubSite.site?.published === false;
}

export const hubSite = $state<{ key: string; site: HubSite | null; loading: boolean }>({ key: "", site: null, loading: false });

const MAX_AGE_MS = 6 * 60 * 60 * 1000;

/** Menü aus dem HTML einer Hub-Seite lesen. */
export function parseNav(doc: Document, base: string): HubNavItem[] | null {
  const root = doc.querySelector(".hub-main-navbar-items");
  if (!root) return null;
  const items: HubNavItem[] = [];
  let category = "";
  for (const el of root.querySelectorAll(".hub-main-navbar__category, a.hub-main-navbar__item")) {
    if (el.classList.contains("hub-main-navbar__category")) {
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

/** Inhalt der Startseite: Widget-Seite (.hub-vlayout) oder Wiki-Inhalt (article.hub-text). */
function extractContent(doc: Document, base: string, ev: EventConfig): string | null {
  const root = doc.querySelector("main .hub-vlayout, .hub-vlayout") ?? doc.querySelector("article.hub-text");
  if (!root) return null;
  // Streams der Startseite (vocPlayer) gibt es in der App nativ
  for (const el of root.querySelectorAll(".hub-hlayout, .hub-index-stream__name")) el.remove();
  sanitize(root, base, ev);
  const html = root.innerHTML.trim();
  return root.textContent?.trim() ? html : null;
}

async function fetchDoc(url: string): Promise<{ doc: Document; url: string } | null> {
  const f: typeof fetch = isTauri() ? ((await import("@tauri-apps/plugin-http")).fetch as typeof fetch) : fetch;
  const res = await f(url, { headers: { Accept: "text/html" } });
  if (!res.ok) return null;
  const finalUrl = res.url || url;
  // Weiterleitung zur Anmeldung/zum Ticket = nicht öffentlich
  if (/\/accounts\/(login|ticket)|\/ticket\/redeem/.test(finalUrl)) return null;
  return { doc: new DOMParser().parseFromString(await res.text(), "text/html"), url: finalUrl };
}

export async function fetchHubSite(ev: EventConfig, lang: string): Promise<HubSite> {
  const site: HubSite = { content: null, nav: null, published: null };
  let reached = false;
  let lastError: unknown = null;
  // Startseite (index), Einstieg (landing → index), Wiki-Startseite als Rückfall
  for (const path of ["index/", "", "wiki/hub/start/"]) {
    let page: Awaited<ReturnType<typeof fetchDoc>> = null;
    try {
      page = await fetchDoc(`${ev.hubBase}/${lang}/${path}`);
      reached = true;
    } catch (e) {
      lastError = e;
      page = null;
    }
    if (!page) continue;
    if (path === "index/") site.published = !/\/under_construction\/?$/.test(new URL(page.url).pathname);
    site.nav ??= parseNav(page.doc, page.url);
    site.content ??= extractContent(page.doc, page.url, ev);
    if (site.nav && site.content) break;
  }
  // Hub gar nicht erreichbar → nichts zwischenspeichern (später erneut versuchen)
  if (!reached) throw lastError ?? new Error("Hub nicht erreichbar");
  return site;
}

/** Laden (Speicher sofort, Netz alle 6 Stunden). */
export async function loadHubSite(ev: EventConfig, lang: string): Promise<void> {
  const key = `${ev.id}:${lang}`;
  if (hubSite.key !== key) {
    hubSite.key = key;
    hubSite.site = null;
  }
  const apply = (v: HubSite) => {
    if (hubSite.key === key) hubSite.site = v;
  };
  hubSite.loading = true;
  try {
    apply(await cachedResource(`${ev.id}:site-${lang}`, MAX_AGE_MS, () => fetchHubSite(ev, lang), apply));
  } catch {
    /* offline und nichts gespeichert → eingebautes Menü */
  } finally {
    hubSite.loading = false;
  }
}
