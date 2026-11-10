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
