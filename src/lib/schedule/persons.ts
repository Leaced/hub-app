/**
 * Vortragende. Der Hub legt für importierte Vorträge eigene Profile an, die die API nicht
 * herausgibt (nicht öffentlich) – Name, Text und Bild stehen aber im Fahrplan.
 */
import type { Person, Session } from "./types";

/** Kennung für die Personenseite (#/users/<id>), "" = unbekannt, dann gibt es keinen Link */
export const personId = (p: Person): string => p.username || p.slug;

export const personNames = (s: Session): string[] => s.persons.map((p) => p.name).filter(Boolean);

const same = (p: Person, id: string) => [p.username, p.slug].some((x) => x && x.toLowerCase() === id.toLowerCase());

export function findPerson(sessions: Session[], id: string): { person: Person; sessions: Session[] } | null {
  const own = sessions.filter((s) => s.persons.some((p) => same(p, id)));
  const all = own.flatMap((s) => s.persons.filter((p) => same(p, id)));
  if (!all.length) return null;
  // Dieselbe Person kann mehrfach vorkommen, nicht immer mit Text und Bild
  const pick = (k: "slug" | "avatar" | "bio") => all.find((p) => p[k])?.[k] ?? "";
  return { person: { ...all[0], slug: pick("slug"), avatar: pick("avatar"), bio: pick("bio") }, sessions: own };
}
