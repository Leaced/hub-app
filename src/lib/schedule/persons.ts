/**
 * Beteiligte Personen. Ihr Profil (/profiles/) hängt nicht an einem Hub-Konto: Die guid steht in
 * schedule.json und in der API, einen Benutzernamen gibt es nur, wenn die Person ihn zeigt.
 * Ältere Hub-Versionen kennen nur Benutzername und Slug.
 */
import type { ParticipantRole } from "$lib/api/types";
import type { Person, Session } from "./types";

export const isUuid = (v: string): boolean => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);

/** Weg zur Personenseite (Modul users), null = keine Kennung bekannt, dann gibt es keinen Link */
export function personRoute(p: Person): [string, ...string[]] | null {
  const id = p.guid || p.username;
  if (id) return ["users", id];
  if (p.code) return ["users", "profile", p.code];
  return p.slug ? ["users", p.slug] : null;
}

/** Reihenfolge der Gruppen wie im Hub */
const ROLES: ParticipantRole[] = ["SPEAKER", "HOST", "MODERATOR", "CONTRIBUTOR", "GUEST"];
export const roleOf = (p: Pick<Person, "role">): ParticipantRole => (ROLES.includes(p.role as ParticipantRole) ? (p.role as ParticipantRole) : "SPEAKER");

export function personsByRole(s: Session): { role: ParticipantRole; persons: Person[] }[] {
  return ROLES.map((role) => ({ role, persons: s.persons.filter((p) => roleOf(p) === role) })).filter((g) => g.persons.length);
}

/** Alle Namen (für die Suche) */
export const personNames = (s: Session): string[] => s.persons.map((p) => p.name).filter(Boolean);

/** Wer vorträgt – gibt es niemanden, die übrigen Beteiligten (für Listen) */
export function speakerNames(s: Session): string[] {
  const speakers = s.persons.filter((p) => roleOf(p) === "SPEAKER");
  return (speakers.length ? speakers : s.persons).map((p) => p.name).filter(Boolean);
}

const same = (p: Person, id: string) => [p.guid, p.username, p.slug, p.code].some((x) => x && x.toLowerCase() === id.toLowerCase());

/** id: guid, Benutzername, Slug oder Kurzcode */
export function findPerson(sessions: Session[], id: string): { person: Person; sessions: Session[] } | null {
  if (!id) return null;
  const own = sessions.filter((s) => s.persons.some((p) => same(p, id)));
  const all = own.flatMap((s) => s.persons.filter((p) => same(p, id)));
  if (!all.length) return null;
  // Dieselbe Person kann mehrfach vorkommen, nicht immer mit allen Angaben
  const pick = (k: "guid" | "code" | "username" | "slug" | "avatar" | "bio") => all.find((p) => p[k])?.[k] ?? "";
  return {
    person: { ...all[0], guid: pick("guid"), code: pick("code"), username: pick("username"), slug: pick("slug"), avatar: pick("avatar"), bio: pick("bio") },
    sessions: own,
  };
}

/** Was eine Person bei einem Eintrag macht: laut Profil (nach Eintrag), sonst laut Fahrplan */
export function personAt(s: Session, ids: string[]): Pick<Person, "role" | "title"> | undefined {
  return s.persons.find((p) => ids.some((id) => id && same(p, id)));
}
