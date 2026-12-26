/**
 * Hub-Seiten als HTML laden (ohne Anmeldung, wie ein Browser ohne Sitzung).
 * Für Startseite, Seitenmenü und Wiki gibt es keine API – siehe site.svelte.ts und pages.ts.
 */
import { httpRead } from "$lib/core/net";

const TIMEOUT_MS = 15_000;

export type HubDoc =
  | { status: "ok"; doc: Document; url: string }
  /** Weiterleitung zur Anmeldung oder zum Ticket: nur für angemeldete Personen sichtbar */
  | { status: "private"; url: string }
  /** Veranstaltung im Hub noch nicht veröffentlicht („Kommt bald“) */
  | { status: "unpublished"; doc: Document; url: string }
  | { status: "http"; code: number; url: string };

/** Teile einer Hub-Seite, die nicht zum Inhalt gehören */
const CHROME =
  "nav, header, footer, form, dialog, [popover], script, style, #messages, #hub-main-navbar, .hub-main-navbar, .hub-mobile-navbar, .hub-top-nav, .hub-breadcrumbs, .btn, .visually-hidden";

/**
 * Inhalt einer Hub-Seite über den Seitenaufbau (Ziel des Sprunglinks „Zum Inhalt“), ohne
 * Kopf, Menü und Knöpfe. Rückfall, wenn die Seite nicht die Klassen benutzt, die der
 * veröffentlichte Hub-Code kennt. null = kein Inhaltsbereich, also wohl keine Hub-Seite.
 */
export function pageContent(doc: Document): Element | null {
  const root = doc.querySelector("#content") ?? doc.querySelector("main");
  if (!root) return null;
  const copy = root.cloneNode(true) as Element;
  for (const el of copy.querySelectorAll(CHROME)) el.remove();
  return copy;
}

/** Wirft nur, wenn der Hub nicht erreichbar ist (offline, Zeitüberschreitung). */
export async function fetchHubDoc(url: string): Promise<HubDoc> {
  return httpRead<HubDoc>(url, { headers: { Accept: "text/html" }, timeoutMs: TIMEOUT_MS }, async (res) => {
    const finalUrl = res.url || url;
    const path = new URL(finalUrl).pathname;
    // zuerst die Weiterleitung prüfen – unabhängig davon, was die Anmeldeseite antwortet
    if (/\/accounts\/(login|ticket)|\/ticket\/redeem/.test(path)) return { status: "private", url: finalUrl };
    if (!res.ok) return { status: "http", code: res.status, url: finalUrl };
    const doc = new DOMParser().parseFromString(await res.text(), "text/html");
    return { status: /\/under_construction\/?$/.test(path) ? "unpublished" : "ok", doc, url: finalUrl };
  });
}
