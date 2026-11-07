/**
 * Vorschläge für den Empfänger einer Direktnachricht.
 *
 * Die Hub-API hat keine Personensuche (/users/ liefert nur einzelne Profile per Benutzername,
 * die Hub-Suche findet keine Personen). Deshalb Vorschläge nur aus bisherigen
 * Nachrichtenkontakten. Eingetippte Namen werden einzeln über /users/{name} geprüft –
 * erst nach einer Tipp-Pause, mit Zwischenspeicher, laufende Anfragen werden verworfen.
 */
import { getUser, listMessages } from "$lib/api/hub";

export interface Person {
  username: string;
  name: string;
  /** Woher bekannt: Nachrichtenkontakt oder per Nachschlagen bestätigt */
  source: "messages" | "lookup";
}

function add(map: Map<string, Person>, username: unknown, name: unknown, source: Person["source"]) {
  if (typeof username !== "string" || !username.trim()) return;
  const key = username.toLowerCase();
  const existing = map.get(key);
  if (existing) {
    if (!existing.name && typeof name === "string") existing.name = name;
    return;
  }
  map.set(key, { username, name: typeof name === "string" ? name : "", source });
}

/** Alle Nachrichtenkontakte (Absender und Empfänger). Wirft nie. */
export async function knownPeople(): Promise<Person[]> {
  const map = new Map<string, Person>();
  const [received, sent] = await Promise.all([listMessages("received").catch(() => []), listMessages("sent").catch(() => [])]);
  for (const m of [...received, ...sent]) {
    add(map, m.sender?.username, "", "messages");
    add(map, m.recipient?.username, "", "messages");
  }
  return [...map.values()];
}

/** Treffer für die Eingabe: Anfang vor Teilwort, Benutzername vor Anzeigename. */
export function matchPeople(people: Person[], query: string, limit = 8): Person[] {
  const q = query.trim().toLowerCase().replace(/^@/, "");
  if (!q) return [];
  const scored: { p: Person; score: number }[] = [];
  for (const p of people) {
    const u = p.username.toLowerCase();
    const n = p.name.toLowerCase();
    const score = u === q ? 0 : u.startsWith(q) ? 1 : n.startsWith(q) ? 2 : u.includes(q) ? 3 : n.includes(q) ? 4 : -1;
    if (score >= 0) scored.push({ p, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.p.username.localeCompare(b.p.username))
    .slice(0, limit)
    .map((s) => s.p);
}

/** Pause nach dem letzten Tastendruck, bevor im Hub nachgeschlagen wird */
export const LOOKUP_DELAY_MS = 1200;
const lookups = new Map<string, Promise<Person | null>>();

/** Genau diesen Benutzernamen im Hub nachschlagen (null = gibt es nicht/nicht öffentlich). Zwischengespeichert. */
export function lookupPerson(username: string): Promise<Person | null> {
  const name = username.trim().replace(/^@/, "");
  if (!/^[\w.@+-]{3,150}$/.test(name)) return Promise.resolve(null);
  const key = name.toLowerCase();
  let p = lookups.get(key);
  if (!p) {
    p = getUser(name).then(
      (u) => ({ username: name, name: u.display_name || "", source: "lookup" as const }),
      () => null,
    );
    lookups.set(key, p);
  }
  return p;
}
