/**
 * Adressen von Hub-Seiten, an einer Stelle gesammelt (abgeleitet aus den URL-Mustern
 * im Hub-Code: plainui/urls/i18n.py, backoffice/urls.py, hub/urls_auth.py).
 * Backoffice- und Konto-Basis lassen sich pro Veranstaltung überschreiben.
 */
import type { Link } from "$lib/api/types";
import type { EventConfig } from "$lib/config/events";

export function hubLinks(ev: EventConfig, lang: "de" | "en") {
  const ui = `${ev.hubBase}/${lang}`;
  const bo = ev.backofficeBase ?? `${ev.hubBase}/backoffice`;
  const auth = ev.authBase ?? ev.hubBase;
  return {
    profile: `${ui}/me/`,
    manageBadges: `${ui}/me/manage_badges/`,
    messages: `${ui}/pm/inbox/`,
    search: (q: string) => `${ui}/search/?q=${encodeURIComponent(q)}`,
    backoffice: `${bo}/`,
    createAssembly: `${bo}/assembly/create`,
    createProject: `${bo}/self-organized/projects/create`,
    createSession: `${bo}/self-organized/sessions/new`,
    account: `${auth}/accounts/profile/`,
    changePassword: `${auth}/accounts/password/change/`,
    apiTokens: `${auth}/accounts/api_tokens/`,
    login: `${auth}/accounts/login/`,
    signup: `${auth}/accounts/signup/`,
    assembly: (slug: string) => `${ui}/assembly/${encodeURIComponent(slug)}/`,
    project: (slug: string) => `${ui}/project/${encodeURIComponent(slug)}/`,
    room: (slug: string) => `${ui}/room/${encodeURIComponent(slug)}/`,
    user: (slug: string) => `${ui}/user/${encodeURIComponent(slug)}/`,
    /** Profil einer beteiligten Person */
    person: (code: string) => `${ui}/profile/${encodeURIComponent(code)}/`,
    badge: (id: string) => `${ui}/badge/${encodeURIComponent(id)}/`,
    tag: (name: string) => `${ui}/tag/${encodeURIComponent(name.toLowerCase())}/`,
    exchanges: `${ui}/exchanges/`,
    exchange: (slug: string) => `${ui}/exchanges/${encodeURIComponent(slug)}/`,
    exchangeEntry: (slug: string, id: string) => `${ui}/exchanges/${encodeURIComponent(slug)}/entry/${encodeURIComponent(id)}/`,
  };
}

/**
 * Links aus der API für die Anzeige. Sie kommen von Benutzern: Nur was sich im Browser oder
 * Mailprogramm öffnen lässt, bleibt übrig.
 */
export function webLinks(links: Link[] | null | undefined): { url: string; title: string }[] {
  if (!Array.isArray(links)) return [];
  return links
    .map((l) => ({ url: typeof l?.link === "string" ? l.link.trim() : "", title: typeof l?.name === "string" ? l.name.trim() : "" }))
    .filter((l) => /^(https?:\/\/|mailto:)./i.test(l.url));
}

/**
 * „Melden“ für eine Hub-Seite, wie build_report_url im Hub (core/jinja2/environment.py).
 * key: Suchbegriff für die Moderation, normalerweise der Slug
 */
export function reportLink(ev: Pick<EventConfig, "hubBase">, lang: "de" | "en", url: string, key = ""): string {
  const page = `${ev.hubBase}/${lang}/${shareLink(ev, url).slice(ev.hubBase.length + 1)}`;
  const query = new URLSearchParams({ kind: "url", kind_data: page, next: new URL(page).pathname });
  if (key) query.set("lookup_key", key);
  return `${ev.hubBase}/${lang}/report/?${query}`;
}

/** Adresse zum Weitergeben: ohne Sprache – der Hub nimmt dann die der Person, die sie öffnet. */
export function shareLink(ev: Pick<EventConfig, "hubBase">, url: string): string {
  for (const lang of ["de", "en"]) {
    const base = `${ev.hubBase}/${lang}/`;
    if (url.startsWith(base)) return `${ev.hubBase}/${url.slice(base.length)}`;
  }
  return url;
}
