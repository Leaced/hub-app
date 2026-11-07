/**
 * Vorschläge für den Empfänger einer Direktnachricht.
 *
 * Die Hub-API hat keine Personensuche (/users/ liefert nur einzelne Profile per Benutzername,
 * die Hub-Suche findet keine Personen). Deshalb Vorschläge aus dem, was die App kennt:
 * bisherige Absender/Empfänger und Vortragende aus den Hub-Events. Eingetippte Namen, die
 * dort fehlen, werden einzeln über /users/{name} nachgeschlagen.
 */
import { getUser, listMessages } from "$lib/api/hub";
import type { HubEvent } from "$lib/api/types";
import { getEvent } from "$lib/config/events";
import { settings } from "$lib/core/settings.svelte";
import { idbGet } from "$lib/storage/idb";

export interface Person {
  username: string;
  name: string;
  /** Woher bekannt: Nachrichten oder Vortragende */
  source: "messages" | "speaker" | "lookup";
}

function add(map: Map<string, Person>, username: unknown, name: unknown, source: Person["source"]) {
  if (typeof username !== "string" || !username.trim()) return;
  const key = username.toLowerCase();
  const existing = map.get(key);
  // Nachrichten-Kontakte zuerst; Anzeigename ergänzen, wenn bekannt
  if (existing) {
    if (!existing.name && typeof name === "string") existing.name = name;
    return;
  }
  map.set(key, { username, name: typeof name === "string" ? name : "", source });
}

/** Alle bekannten Personen (Nachrichten zuerst, dann Vortragende). Wirft nie. */
export async function knownPeople(): Promise<Person[]> {
  const map = new Map<string, Person>();
  const [received, sent] = await Promise.all([listMessages("received").catch(() => []), listMessages("sent").catch(() => [])]);
  for (const m of [...received, ...sent]) {
    add(map, m.sender?.username, "", "messages");
    add(map, m.recipient?.username, "", "messages");
  }
  try {
    const cached = await idbGet<{ value: HubEvent[] }>("cache", `${getEvent(settings.eventId).id}:events`);
    for (const e of Array.isArray(cached?.value) ? cached.value : []) {
      for (const s of Array.isArray(e?.speakers) ? e.speakers : []) add(map, s?.username, s?.display_name, "speaker");
    }
  } catch {
    /* kein Fahrplan gespeichert */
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
    if (score >= 0) scored.push({ p, score: score * 10 + (p.source === "messages" ? 0 : 1) });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.p.username.localeCompare(b.p.username))
    .slice(0, limit)
    .map((s) => s.p);
}

/** Genau diesen Benutzernamen im Hub nachschlagen (null = gibt es nicht/nicht öffentlich). */
export async function lookupPerson(username: string): Promise<Person | null> {
  const name = username.trim().replace(/^@/, "");
  if (!/^[\w.@+-]{2,150}$/.test(name)) return null;
  try {
    const u = await getUser(name);
    return { username: name, name: u.display_name || "", source: "lookup" };
  } catch {
    return null;
  }
}
