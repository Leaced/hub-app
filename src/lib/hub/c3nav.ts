/**
 * Orte in c3nav (Karte und Navigation im Gebäude, https://c3nav.de).
 *
 * c3nav übernimmt Assemblies, Projekte und Räume aus dem Hub (importhub.py): Der Slug bleibt
 * gleich und zusätzlich führt die Hub-ID zum Ort. Der Hub selbst verlinkt so (c3nav://<id>).
 * Offizielle Säle pflegt c3nav von Hand, dort passt der Name („access“). Damit kein Link ins
 * Leere führt, fragt die App vorher bei c3nav nach (offene API, ohne Anmeldung).
 */
import type { Link } from "$lib/api/types";
import type { EventConfig } from "$lib/config/events";
import { httpRead } from "$lib/core/net";
import { cachedResource } from "$lib/storage/idb";

export interface C3navPlace {
  url: string;
  /** Name und Lage laut c3nav, z. B. „access“ – „Halle A4, Ebene 0“ (leer bei fertigen Links) */
  title: string;
  subtitle: string;
}

/** Was der Hub über einen Ort weiß */
export interface PlaceHint {
  id?: string;
  slug?: string;
  name?: string;
  /** offizieller Raum bzw. nur der Name bekannt: auch über den Namen suchen */
  byName?: boolean;
  links?: Pick<Link, "url">[] | null;
  /** Texte, in denen ein c3nav-Link stehen kann */
  texts?: string[];
}

const MAX_AGE_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 8000;

export function isC3navUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (u.hostname === "c3nav.de" || u.hostname.endsWith(".c3nav.de"));
  } catch {
    return false;
  }
}

/** Fertiger Link auf einen Ort (/l/…) in Links oder Text; die Startseite der Karte zählt nicht */
export function explicitLink(hint: PlaceHint): string | null {
  const urls = [...(hint.links ?? []).map((l) => l?.url ?? ""), ...(hint.texts ?? []).flatMap((x) => x.match(/https:\/\/[\w.-]*c3nav\.de\/[^\s)\]"'<>]+/g) ?? [])];
  return urls.find((u) => isC3navUrl(u) && /^\/(embed\/)?[lod]\/./.test(new URL(u).pathname)) ?? null;
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Mögliche Kennungen in c3nav, die sicherste zuerst */
export function c3navSlugs(hint: PlaceHint): string[] {
  const out: string[] = [];
  if (hint.id && /^[0-9a-f-]{36}$/i.test(hint.id)) out.push(hint.id.toLowerCase());
  // c3nav: item.slug.lower().replace('_', '-')
  const slug = hint.slug?.toLowerCase().replace(/_/g, "-") ?? "";
  if (slug) out.push(slug);
  if (hint.byName) {
    // Pretalx-Räume heißen im Hub „29-access“
    out.push(slug.replace(/^\d+-/, ""), slugify(hint.name ?? ""));
  }
  return [...new Set(out)].filter((s) => /^[a-z0-9-]{2,80}$/.test(s));
}

async function lookup(base: string, slug: string, lang: string): Promise<C3navPlace | null> {
  return httpRead(
    `${base}/api/v2/map/locations/by-slug/${encodeURIComponent(slug)}/`,
    { headers: { Accept: "application/json", "Accept-Language": lang, "X-API-Key": "anonymous" }, timeoutMs: TIMEOUT_MS },
    async (res) => {
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const v = (await res.json()) as Record<string, unknown>;
      const str = (x: unknown) => (typeof x === "string" ? x : "");
      const target = str(v.slug) || str(v.effective_slug) || slug;
      return { url: `${base}/l/${encodeURIComponent(target)}/`, title: str(v.title), subtitle: str(v.subtitle) };
    },
  );
}

/** Ort suchen; null = c3nav kennt ihn nicht. Wirft nur, wenn c3nav nicht erreichbar und nichts gespeichert ist. */
export async function findPlace(ev: Pick<EventConfig, "id" | "c3navBase">, lang: string, hint: PlaceHint): Promise<C3navPlace | null> {
  const link = explicitLink(hint);
  if (link) return { url: link, title: "", subtitle: "" };
  const slugs = c3navSlugs(hint);
  const base = ev.c3navBase;
  if (!base || !slugs.length) return null;
  return cachedResource(`${ev.id}:c3nav:${lang}:${slugs.join("|")}`, MAX_AGE_MS, async () => {
    for (const slug of slugs) {
      const place = await lookup(base, slug, lang);
      if (place) return place;
    }
    return null;
  });
}
