/**
 * HTML aus dem Hub in der App anzeigen (Hub-Startseite: site.svelte.ts, Wiki: pages.ts).
 * Für diese Seiten gibt es keine API; die App lädt sie als HTML, entfernt alles Aktive
 * (Skripte, Formulare, Stile, Ereignisse) und schreibt Links um:
 * Hub-Seiten, die es nativ gibt, öffnen sich in der App, alles andere im Browser.
 */
import type { EventConfig } from "$lib/config/events";

/** Einträge, die Hub-Links per Slug nennen; die ID kommt aus der API */
export type ResolveType = "assemblies" | "projects" | "events" | "rooms";

export type LinkTarget =
  | { kind: "app"; route: string[] }
  | { kind: "resolve"; type: ResolveType; slug: string }
  | { kind: "external"; url: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Unterseiten einer Wiki-Seite, die es nur im Hub gibt (plainui/urls/i18n.py: static_page_patterns) */
const WIKI_HUB_ONLY = new Set(["edit", "history", "source", "diff"]);

/**
 * Wiki-Adressen: wiki/<seite>/, wiki/<namensraum>/<seite>/, wiki/list/, wiki/<namensraum>/list/.
 * null = bleibt im Hub (Bearbeiten, Verlauf, Quelltext, Vergleich).
 */
function wikiTarget(rest: string[]): LinkTarget | null {
  if (!rest.length) return { kind: "app", route: ["wiki"] };
  if (rest.length > 2) return null;
  const last = rest[rest.length - 1];
  if (last === "list") return { kind: "app", route: ["wiki", "list", ...rest.slice(0, -1)] };
  if (rest.length === 2 && WIKI_HUB_ONLY.has(last)) return null;
  return { kind: "app", route: ["wiki", "p", ...rest] };
}

/**
 * Externe Links in Hub-Texten laufen über eine Zwischenseite:
 * /<lang>/dereferrer/<hash>?url=<adresse>:<signatur>. Die App öffnet externe Adressen ohnehin
 * getrennt im Browser und nimmt deshalb gleich das Ziel.
 */
function dereferrerTarget(u: URL): LinkTarget | null {
  const raw = u.searchParams.get("url")?.replace(/:[\w-]{43}$/, "");
  if (!raw || !/^https?:\/\//i.test(raw)) return null;
  try {
    return { kind: "external", url: new URL(raw).href };
  } catch {
    return null;
  }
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
    return { kind: "external", url: u.href };
  }
  const hub = { kind: "external" as const, url: u.href };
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
    case "schedule":
    case "fahrplan": {
      // Filter stehen im Query (?favorited=1&kind=sos) oder im Pfad (kind:sos, früher kind=sos)
      const q = new URLSearchParams(u.search);
      for (const p of parts.slice(1)) {
        const m = p.match(/^(\w+)[:=](.+)$/);
        if (m) q.append(m[1], m[2]);
      }
      const kind = q.getAll("kind").length === 1 ? q.get("kind") : "";
      if (q.has("assembly")) return hub; // Fahrplan einer Assembly: den Filter kennt die App nicht
      if (["1", "y", "true"].includes(q.get("favorited") ?? q.get("my") ?? "")) return { kind: "app", route: ["schedule", "my"] };
      if (kind === "sos" || kind === "lightning") return { kind: "app", route: ["schedule", kind] };
      return { kind: "app", route: ["schedule"] };
    }
    case "upcoming":
      return { kind: "app", route: ["schedule"] };
    case "room":
      if (!b) return hub;
      return UUID.test(b) ? { kind: "app", route: ["rooms", b] } : { kind: "resolve", type: "rooms", slug: b };
    case "badge":
      return b && UUID.test(b) && parts.length === 2 ? { kind: "app", route: ["badges", "b", b] } : hub;
    case "exchanges":
      if (parts.length === 4 && parts[2] === "entry" && /^\d+$/.test(parts[3])) return { kind: "app", route: ["exchanges", b, parts[3]] };
      // Gefilterte Listen, Anlegen und Bearbeiten gibt es nur im Hub
      return parts.length <= 2 ? { kind: "app", route: ["exchanges", ...parts.slice(1)] } : hub;
    case "profile":
      return b && parts.length === 2 ? { kind: "app", route: ["users", "profile", b] } : hub;
    case "badges":
      return { kind: "app", route: ["badges", "all"] };
    case "user":
      return b && !UUID.test(b) ? { kind: "app", route: ["users", b] } : hub;
    case "tag":
      return b && parts.length === 2 ? { kind: "app", route: ["tags", b] } : hub;
    case "dereferrer":
      return dereferrerTarget(u) ?? hub;
    case "pm":
      return { kind: "app", route: ["messages"] };
    case "wiki":
      return wikiTarget(parts.slice(1)) ?? hub;
    case "me":
      if (b === "manage_badges") return { kind: "app", route: ["badges", "manage"] };
      return b ? hub : { kind: "app", route: ["profile"] };
    default:
      return hub;
  }
}

// --- HTML laden und bereinigen ------------------------------------------------------------

/**
 * Aufbau des bereinigten HTML, Teil der Schlüssel im Offline-Speicher. Erhöhen, wenn sanitize() etwas
 * anderes liefert: Sonst zeigt die App nach einem Update gespeicherte Seiten, zu denen die Stile nicht passen.
 */
export const HTML_FORMAT = 3;

const DROP = new Set(["script", "style", "iframe", "object", "embed", "form", "input", "button", "select", "textarea", "noscript", "template", "link", "meta", "svg", "math", "video", "audio", "canvas"]);
const KEEP = new Set([
  "p", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "a", "strong", "em", "b", "i", "u", "code", "pre", "blockquote",
  "br", "hr", "img", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "del", "s", "sup", "sub", "details", "summary",
  "figure", "figcaption", "dl", "dt", "dd", "mark", "small", "kbd", "aside",
]);
const ATTRS: Record<string, string[]> = {
  a: ["href"],
  img: ["src", "alt", "width", "height"],
  th: ["colspan", "rowspan"],
  td: ["colspan", "rowspan"],
  ol: ["start"],
  aside: ["data-alert"],
};
const HEADINGS = new Set(["h2", "h3", "h4", "h5", "h6"]);
const ALERT_KINDS = new Set(["info", "warning", "danger", "success"]);
/** Vorsatz für Sprungmarken aus dem Hub, damit sie nie mit IDs der App kollidieren */
export const ANCHOR_PREFIX = "w-";
const anchorId = (id: string | null | undefined) => (id && /^[^\s"'<>]{1,100}$/.test(id) ? ANCHOR_PREFIX + id : null);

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
      h.setAttribute("data-top", ""); // im Hub größer und in eigener Farbe (HubContent)
      const id = anchorId(el.getAttribute("id"));
      if (id) h.setAttribute("id", id);
      h.append(...el.childNodes);
      el.replaceWith(h);
      continue;
    }
    // Hinweiskästen des Hubs (Markdown „AlertBlock“, components/alert.html.j2)
    if (el.classList.contains("hub-alert")) {
      const box = doc.createElement("aside");
      const kind = [...el.classList].find((c) => c.startsWith("hub-alert--"))?.slice(11) ?? "";
      box.setAttribute("data-alert", ALERT_KINDS.has(kind) ? kind : "info");
      box.append(...el.childNodes);
      el.replaceWith(box);
      continue;
    }
    if (!KEEP.has(tag)) {
      el.replaceWith(...el.childNodes); // auspacken, Inhalt behalten
      continue;
    }
    // vor dem Entfernen der Attribute merken
    const id = HEADINGS.has(tag) ? anchorId(el.getAttribute("id")) : null;
    const missing = tag === "a" && el.classList.contains("internal-nonexist");
    const allowed = ATTRS[tag] ?? [];
    for (const attr of [...el.attributes]) if (!allowed.includes(attr.name)) el.removeAttribute(attr.name);
    if (id) el.setAttribute("id", id);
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
      // Sprungmarke innerhalb der Seite (HubContent scrollt dorthin; die App nutzt # für Routen)
      if (href?.startsWith("#") && href.length > 1) {
        let name = href.slice(1);
        try {
          name = decodeURIComponent(name);
        } catch {
          /* so lassen */
        }
        const target = anchorId(name);
        if (target) {
          el.setAttribute("href", "#" + target);
          el.setAttribute("data-anchor", target);
        } else el.removeAttribute("href");
        continue;
      }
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
      // Wiki-Seite, die es (noch) nicht gibt
      if (missing) el.setAttribute("data-missing", "");
    }
  }
}
