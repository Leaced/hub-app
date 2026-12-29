/**
 * Tauschbörsen des Hubs nativ lesen.
 *
 * Eine API dafür gibt es nicht. Wie beim Wiki (pages.ts) liefert der Hub öffentliche Einträge
 * aber ohne Anmeldung (plainui/views/exchanges.py), deshalb liest die App sie aus dem HTML.
 * Anlegen, Bearbeiten und private Einträge gibt es nur im Hub.
 */
import type { EventConfig } from "$lib/config/events";
import { cachedResource, idbGet } from "$lib/storage/idb";
import { fetchHubDoc, pageContent, type HubDoc } from "./fetch";
import { hubLinks } from "./links";
import { HTML_FORMAT, linkTarget, sanitize } from "./wiki";

export interface Exchange {
  slug: string;
  title: string;
  description: string;
}

export interface ExchangeOverview {
  /** Einleitung der Orga (bereinigtes HTML), "" = keine */
  intro: string;
  exchanges: Exchange[];
}

export interface ExchangeEntry {
  /** Nummer des Eintrags im Hub (führt zu seiner Seite), sonst nur eindeutig in der Liste */
  id: string;
  title: string;
  /** Angebot, Anfrage, Tausch … – Bezeichnung des Hubs in der gewählten Sprache */
  type: string;
  category: string;
  owner: { name: string; route: string[] | null };
  /** ISO-Zeitpunkte, "" = keine Angabe */
  created: string;
  until: string;
  /** Text und Kontaktdaten, bereinigt */
  html: string;
  /** abgelaufen oder erledigt */
  inactive: boolean;
  /** Adresse zum Melden dieses Eintrags */
  report: string;
}

export interface ExchangePage {
  title: string;
  entries: ExchangeEntry[];
  /** Es gibt mehr Einträge, als die App geladen hat */
  more: boolean;
  /** Seitenaufbau unbekannt: statt der Einträge der ganze Inhalt (bereinigtes HTML), sonst "" */
  html: string;
}

type Ev = Pick<EventConfig, "hubBase">;

const MAX_AGE_MS = 10 * 60 * 1000;
/** Der Hub liefert sonst alle Einträge auf einer Seite. Obergrenze, falls er doch blättert */
const MAX_PAGES = 20;

const textOf = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim() ?? "";

function absolute(href: string | null | undefined, base: string): string {
  try {
    return href ? new URL(href, base).href : "";
  } catch {
    return "";
  }
}

/** Bereinigte Kopie eines Elements, "" = ohne sichtbaren Inhalt */
function clean(el: Element, url: string, ev: Ev): string {
  const copy = el.cloneNode(true) as Element;
  sanitize(copy, url, ev);
  return textOf(copy) || copy.querySelector("img") ? copy.innerHTML.trim() : "";
}

const slugOf = (href: string, ev: Ev) => {
  const target = linkTarget(href, ev);
  return target?.kind === "app" && target.route[0] === "exchanges" ? (target.route[1] ?? "") : "";
};

/** exchanges/overview.html.j2 */
export function parseExchangeOverview(doc: Document, url: string, ev: Ev): ExchangeOverview {
  const root = pageContent(doc);
  if (!root) throw new Error("Unerwartete Antwort vom Hub");
  const exchanges: Exchange[] = [];
  for (const a of root.querySelectorAll("a[href]")) {
    const slug = slugOf(absolute(a.getAttribute("href"), url), ev);
    const description = textOf(a.querySelector("p"));
    const title = textOf(a.querySelector(".hub-text-list-item-title")) || textOf(a).slice(0, description ? -description.length : undefined).trim();
    if (slug && title && !exchanges.some((x) => x.slug === slug)) exchanges.push({ slug, title, description });
  }
  // Die Liste zeigt die App selbst; übrig bleibt, was die Orga darüber geschrieben hat
  root.querySelector(".hub-list, .hub-empty-section")?.parentElement?.remove();
  for (const h of root.querySelectorAll("h1")) h.remove();
  return { intro: exchanges.length || doc.querySelector(".hub-empty-section") ? clean(root, url, ev) : "", exchanges };
}

/** Eine Seite von exchanges/list.html.j2 mit components/list_entry.html.j2; next = Adresse der nächsten Seite */
export function parseExchangePage(doc: Document, url: string, ev: Ev): { page: Omit<ExchangePage, "more">; next: string } {
  const main = doc.querySelector("#content") ?? doc.querySelector("main");
  if (!main) throw new Error("Unerwartete Antwort vom Hub");
  const title = textOf(doc.querySelector("h1.hub-head-page") ?? main.querySelector("h1"));
  const entries: ExchangeEntry[] = [];
  for (const card of main.querySelectorAll("article.hub-card")) {
    const name = textOf(card.querySelector(".card-header"));
    if (!name) continue;
    const links = [...card.querySelectorAll("a[href]")].filter((a) => !a.closest(".card-body"));
    const hrefOf = (a: Element | undefined) => absolute(a?.getAttribute("href"), url);
    const owner = links.find((a) => /\/(user|profile)\/[^/]+\/?$/.test(hrefOf(a)));
    const report = hrefOf(links.find((a) => /\/report\/\?/.test(hrefOf(a))));
    const target = owner && linkTarget(hrefOf(owner), ev);
    const times = [...card.querySelectorAll("time[datetime]")].map((x) => isoTime(x.getAttribute("datetime")));
    const texts = [...card.querySelectorAll(".card-body .hub-markdown")];
    const body = texts.length ? texts : [...card.querySelectorAll(".card-body")];
    // Inaktive stehen in einer eigenen Liste mit Überschrift
    const list = card.closest("ul");
    const until = times[1] ?? "";
    entries.push({
      id: hrefOf(card.querySelector(".card-header a[href]") ?? undefined).match(/\/entry\/(\d+)\/$/)?.[1] || (report && new URL(report).searchParams.get("kind_data")) || `${url}#${entries.length}`,
      title: name,
      type: textOf(card.querySelector(".hub-tag--primary")),
      category: textOf(links.find((a) => a !== owner && isListLink(hrefOf(a), ev))),
      // Gelöschte Konten stehen ohne Link da
      owner: { name: textOf(owner ?? card.querySelector(".hub-person")), route: target?.kind === "app" ? target.route : null },
      created: times[0] ?? "",
      until,
      html: body.map((x) => clean(x, url, ev)).join("\n"),
      inactive: list?.previousElementSibling?.tagName === "H2",
      report: report.startsWith(`${ev.hubBase}/`) ? report : "",
    });
  }
  const current = Number(new URL(url).searchParams.get("page") ?? 1);
  const next = [...main.querySelectorAll("a[href]")]
    .map((a) => absolute(a.getAttribute("href"), url))
    .find((h) => h.startsWith(`${ev.hubBase}/`) && Number(new URL(h).searchParams.get("page")) === current + 1);
  // Weder Einträge noch der bekannte Aufbau einer leeren Börse
  const unknown = !entries.length && !main.querySelector("[data-filter-form], #delete_entry_form");
  const content = unknown ? pageContent(doc) : null;
  return { page: { title, entries, html: content ? clean(content, url, ev) : "" }, next: next ?? "" };
}

/**
 * Die Kategorie verlinkt auf die Liste: exchanges/<slug>/cat:<kategorie>/, auf der Seite eines Eintrags
 * aber nur exchanges/<slug>/ (update_parameters kennt dort die Filter nicht).
 */
const isListLink = (href: string, ev: Ev) => href.startsWith(`${ev.hubBase}/`) && /\/exchanges\/[^/?]+\/(?!entry\/|new\/)/.test(href);

/** Der Hub schreibt „2026-12-27 10:00:00+00:00“ */
function isoTime(raw: string | null): string {
  const ms = Date.parse((raw ?? "").replace(" ", "T"));
  return Number.isFinite(ms) ? new Date(ms).toISOString() : "";
}

export class PrivateError extends Error {}

function readable(res: HubDoc): { doc: Document; url: string } {
  if (res.status === "ok" || res.status === "unpublished") return res;
  if (res.status === "private" || res.code === 401 || res.code === 403) throw new PrivateError("nicht öffentlich");
  throw new Error(`HTTP ${res.code}`);
}

export function loadExchanges(ev: EventConfig, lang: "de" | "en", onUpdate?: (v: ExchangeOverview) => void): Promise<ExchangeOverview> {
  const load = async () => {
    const { doc, url } = readable(await fetchHubDoc(hubLinks(ev, lang).exchanges));
    return parseExchangeOverview(doc, url, ev);
  };
  return cachedResource(`${ev.id}:exchanges-v${HTML_FORMAT}:${lang}`, MAX_AGE_MS, load, onUpdate);
}

const entriesKey = (ev: EventConfig, lang: string, slug: string) => `${ev.id}:exchange-v${HTML_FORMAT}:${lang}:${slug}`;

export function loadExchange(ev: EventConfig, lang: "de" | "en", slug: string, onUpdate?: (v: ExchangePage) => void): Promise<ExchangePage> {
  const load = async (): Promise<ExchangePage> => {
    let next = hubLinks(ev, lang).exchange(slug);
    let first: Omit<ExchangePage, "more"> | null = null;
    const entries = new Map<string, ExchangeEntry>();
    for (let i = 0; next && i < MAX_PAGES; i++) {
      const { doc, url } = readable(await fetchHubDoc(next));
      const result = parseExchangePage(doc, url, ev);
      first ??= result.page;
      // Kommt beim Blättern ein Eintrag dazu, rutscht einer auf die nächste Seite: nicht doppelt zeigen
      for (const e of result.page.entries) if (!entries.has(e.id)) entries.set(e.id, e);
      next = result.next;
    }
    return { title: first?.title || slug, html: first?.html ?? "", entries: [...entries.values()], more: !!next };
  };
  return cachedResource(entriesKey(ev, lang, slug), MAX_AGE_MS, load, onUpdate);
}

/**
 * Ein Eintrag: sofort aus der gespeicherten Börse, falls bekannt, und in jedem Fall frisch von seiner
 * Seite im Hub (exchanges/view.html.j2, gleicher Aufbau wie in der Liste). null = gibt es nicht (mehr).
 */
export async function loadExchangeEntry(ev: EventConfig, lang: "de" | "en", slug: string, id: string, onUpdate?: (v: ExchangeEntry | null) => void): Promise<ExchangeEntry | null> {
  const stored = await idbGet<{ value: ExchangePage }>("cache", entriesKey(ev, lang, slug)).catch(() => undefined);
  const known = stored?.value?.entries?.find((e) => e.id === id);
  const fresh = fetchHubDoc(hubLinks(ev, lang).exchangeEntry(slug, id)).then((res) => {
    if (res.status === "http" && res.code === 404) return null;
    const { doc, url } = readable(res);
    const entry = parseExchangePage(doc, url, ev).page.entries[0];
    if (!entry) throw new Error("Unerwartete Antwort vom Hub");
    // Ob jemand den Eintrag als erledigt markiert hat, steht nur in der Liste
    return { ...entry, id, inactive: !!known?.inactive || (!!entry.until && Date.parse(entry.until) < Date.now()) };
  });
  if (!known) return fresh;
  fresh.then(onUpdate, () => {});
  return known;
}
