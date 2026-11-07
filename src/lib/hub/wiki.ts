/**
 * Inhalte aus dem Hub-Wiki in der App anzeigen (z. B. die Hub-Startseite).
 *
 * Für Wiki-Seiten gibt es keine API. Die Startseite des Hubs ist eine Widget-Seite
 * (core/widget_pages/builtin/start.yml) aus der Wiki-Seite „hub/start“ und dem Fahrplan.
 * Die App lädt deshalb die Wiki-Seite als HTML (wie ein Browser, ohne Anmeldung),
 * nimmt nur den Inhalt (article.hub-text in plainui/static_page.html.j2), entfernt alles
 * Aktive (Skripte, Formulare, Stile, Ereignisse) und schreibt Links um:
 * Hub-Seiten, die es nativ gibt, öffnen sich in der App, andere Hub-Seiten in der
 * Webansicht, alles andere im Browser.
 */
import type { EventConfig } from "$lib/config/events";
import { isTauri } from "$lib/core/platform";

export type LinkTarget =
  | { kind: "app"; route: string[] }
  | { kind: "resolve"; type: "assemblies" | "projects" | "events"; slug: string }
  | { kind: "hub"; url: string }
  | { kind: "external"; url: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isCccHost(h: string): boolean {
  return h === "ccc.de" || h.endsWith(".ccc.de") || h === "cccv.de" || h.endsWith(".cccv.de");
}

/** Wohin führt ein Link? (rein, ohne Netz – testbar) */
export function linkTarget(raw: string, ev: Pick<EventConfig, "hubBase">): LinkTarget | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol === "mailto:" || u.protocol === "tel:") return { kind: "external", url: u.href };
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const base = new URL(ev.hubBase.replace(/\/+$/, "") + "/");
  if (u.protocol !== base.protocol || u.host !== base.host || !u.pathname.startsWith(base.pathname)) {
    return u.protocol === "https:" && isCccHost(u.hostname) ? { kind: "hub", url: u.href } : { kind: "external", url: u.href };
  }
  const hub = { kind: "hub" as const, url: u.href };
  const parts = u.pathname.slice(base.pathname.length).split("/").filter(Boolean).map(decodeURIComponent);
  if (parts[0] === "de" || parts[0] === "en") parts.shift();
  const [a, b] = parts;
  switch (a) {
    case undefined:
    case "index":
      return { kind: "app", route: ["home"] };
    case "assemblies":
      return { kind: "app", route: ["assemblies"] };
    case "assembly":
      if (!b) return { kind: "app", route: ["assemblies"] };
      return UUID.test(b) ? { kind: "app", route: ["assemblies", b] } : { kind: "resolve", type: "assemblies", slug: b };
    case "projects":
      return { kind: "app", route: ["projects"] };
    case "project":
      if (!b) return { kind: "app", route: ["projects"] };
      return UUID.test(b) ? { kind: "app", route: ["projects", b] } : { kind: "resolve", type: "projects", slug: b };
    case "event":
      if (!b) return { kind: "app", route: ["schedule"] };
      return UUID.test(b) ? { kind: "app", route: ["schedule", "s", b] } : { kind: "resolve", type: "events", slug: b };
    case "events":
      return { kind: "app", route: parts.some((p) => /\bsos\b|kind=sos/.test(p)) ? ["schedule", "sos"] : ["schedule"] };
    case "schedule":
    case "fahrplan":
      return { kind: "app", route: ["schedule"] };
    case "upcoming":
      return { kind: "app", route: ["schedule", "now"] };
    case "rooms":
      return { kind: "app", route: ["rooms"] };
    case "room":
      return b && UUID.test(b) ? { kind: "app", route: ["rooms", b] } : { kind: "app", route: ["rooms"] };
    case "badges":
      return { kind: "app", route: ["badges", "all"] };
    case "user":
      return b && !UUID.test(b) ? { kind: "app", route: ["users", b] } : hub;
    case "pm":
      return { kind: "app", route: ["messages"] };
    case "me":
      return b ? hub : { kind: "app", route: ["profile"] };
    default:
      return hub;
  }
}

// --- HTML laden und bereinigen ------------------------------------------------------------

const DROP = new Set(["script", "style", "iframe", "object", "embed", "form", "input", "button", "select", "textarea", "noscript", "template", "link", "meta", "svg", "math", "video", "audio", "canvas"]);
const KEEP = new Set([
  "p", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "a", "strong", "em", "b", "i", "u", "code", "pre", "blockquote",
  "br", "hr", "img", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "del", "s", "sup", "sub", "details", "summary",
  "figure", "figcaption", "dl", "dt", "dd", "mark", "small", "kbd",
]);
const ATTRS: Record<string, string[]> = { a: ["href"], img: ["src", "alt", "width", "height"], th: ["colspan", "rowspan"], td: ["colspan", "rowspan"], ol: ["start"] };

/** Bereinigt einen Knoten in-place; base dient zum Auflösen relativer Adressen. */
export function sanitize(root: Element, base: string, ev: Pick<EventConfig, "hubBase">): void {
  const doc = root.ownerDocument;
  for (const el of [...root.querySelectorAll("*")].reverse()) {
    const tag = el.tagName.toLowerCase();
    if (DROP.has(tag)) {
      el.remove();
      continue;
    }
    // Überschriften eine Ebene tiefer: h1 gehört der App-Seite
    if (tag === "h1") {
      const h = doc.createElement("h2");
      h.append(...el.childNodes);
      el.replaceWith(h);
      continue;
    }
    if (!KEEP.has(tag)) {
      el.replaceWith(...el.childNodes); // auspacken, Inhalt behalten
      continue;
    }
    const allowed = ATTRS[tag] ?? [];
    for (const attr of [...el.attributes]) if (!allowed.includes(attr.name)) el.removeAttribute(attr.name);
    if (tag === "img") {
      const src = el.getAttribute("src");
      try {
        const abs = src ? new URL(src, base) : null;
        if (!abs || abs.protocol !== "https:") el.remove();
        else {
          el.setAttribute("src", abs.href);
          el.setAttribute("loading", "lazy");
          if (!el.hasAttribute("alt")) el.setAttribute("alt", "");
        }
      } catch {
        el.remove();
      }
    } else if (tag === "a") {
      const href = el.getAttribute("href");
      let abs: string | null = null;
      try {
        abs = href && !href.startsWith("#") ? new URL(href, base).href : null;
      } catch {
        abs = null;
      }
      const target = abs ? linkTarget(abs, ev) : null;
      if (!target) {
        el.removeAttribute("href");
        continue;
      }
      el.setAttribute("href", target.kind === "app" ? "#/" + target.route.map(encodeURIComponent).join("/") : abs!);
      el.setAttribute("data-target", JSON.stringify(target));
      if (target.kind === "external") el.setAttribute("rel", "noopener noreferrer");
    }
  }
}

export interface WikiContent {
  html: string;
  url: string;
}

/** Lädt eine Wiki-Seite des Hubs und gibt bereinigtes HTML zurück (null = keine/nicht öffentlich). */
export async function fetchWikiPage(ev: EventConfig, lang: string, path = "hub/start"): Promise<WikiContent | null> {
  const url = `${ev.hubBase}/${lang}/wiki/${path.replace(/^\/|\/$/g, "")}/`;
  const f: typeof fetch = isTauri() ? ((await import("@tauri-apps/plugin-http")).fetch as typeof fetch) : fetch;
  const res = await f(url, { headers: { Accept: "text/html" } });
  if (!res.ok) return null;
  const finalUrl = res.url || url;
  // Weitergeleitet zur Anmeldung = Seite nicht öffentlich
  if (/\/accounts\/login|\/ticket\/redeem/.test(finalUrl)) return null;
  const doc = new DOMParser().parseFromString(await res.text(), "text/html");
  const article = doc.querySelector("article.hub-text");
  if (!article || !article.textContent?.trim()) return null;
  sanitize(article, finalUrl, ev);
  return { html: article.innerHTML, url: finalUrl };
}
