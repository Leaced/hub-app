/**
 * Vergleich zweier Fahrplanstände (rein, testbar): neu, geändert (Zeit, Ort, Titel), entfallen.
 *
 * Gemerkt wird je Eintrag eine Änderung (changes.svelte.ts). Solange sie nicht angesehen wurde,
 * sammeln sich weitere Änderungen darin: `old` bleibt der Stand, den man zuletzt kannte, `now`
 * ist der aktuelle. Heben sie sich auf (zurückverschoben, neu und wieder weg), verschwindet sie.
 * Der Android-Hintergrunddienst zählt nach denselben Regeln (ScheduleWatchWorker.kt).
 */
import type { Session } from "./types";

/** Was die Ansicht von einem Eintrag braucht – auch dann, wenn es ihn nicht mehr gibt */
export interface Snapshot {
  title: string;
  startMs: number;
  endMs: number;
  room: string;
  roomId?: string;
  location?: string;
  track: string;
}
export type Field = "time" | "place" | "title";
export type Kind = "new" | "changed" | "removed";

export interface Change {
  guid: string;
  kind: Kind;
  /** wann die App die Änderung bemerkt hat (ms) */
  at: number;
  /** War der Eintrag beim Bemerken ein Favorit? (Der Hub entfernt entfallene evtl. aus den Favoriten) */
  favorite: boolean;
  old?: Snapshot;
  now?: Snapshot;
}
export type Changes = Record<string, Change>;

export const snapshot = (s: Session): Snapshot => ({
  title: s.title,
  startMs: s.startMs,
  endMs: s.endMs,
  room: s.room,
  roomId: s.roomId,
  location: s.location,
  track: s.track,
});

const place = (s: Snapshot) => s.room || s.roomId || s.location || "";

export function changedFields(old: Snapshot, now: Snapshot): Field[] {
  const out: Field[] = [];
  if (old.startMs !== now.startMs || old.endMs !== now.endMs) out.push("time");
  if (place(old) !== place(now)) out.push("place");
  if (old.title !== now.title) out.push("title");
  return out;
}

const endOf = (c: Pick<Change, "old" | "now">) => Math.max(c.old?.endMs ?? 0, c.now?.endMs ?? 0);

/** Aus altem und neuem Stand die Art der Änderung bestimmen; null = nichts (mehr) geändert */
function classify(guid: string, old: Snapshot | undefined, now: Snapshot | undefined, at: number, favorite: boolean): Change | null {
  if (!old && !now) return null;
  if (!old) return { guid, kind: "new", at, favorite, now };
  if (!now) return { guid, kind: "removed", at, favorite, old };
  return changedFields(old, now).length ? { guid, kind: "changed", at, favorite, old, now } : null;
}

/**
 * Unterschiede zwischen zwei Ständen. Schon Vergangenes zählt nicht. Ein leerer Stand ist fast
 * immer ein Fehler beim Abruf und gilt nicht als „alles entfällt“ bzw. „alles neu“.
 */
export function diffSessions(before: Session[], after: Session[], favorites: ReadonlySet<string>, at: number): Change[] {
  if (!before.length || !after.length) return [];
  const old = new Map(before.map((s) => [s.guid, s]));
  const out: Change[] = [];
  const add = (guid: string, o?: Session, n?: Session) => {
    const c = classify(guid, o && snapshot(o), n && snapshot(n), at, favorites.has(guid));
    if (c && endOf(c) > at) out.push(c);
  };
  for (const s of after) {
    add(s.guid, old.get(s.guid), s);
    old.delete(s.guid);
  }
  for (const s of old.values()) add(s.guid, s, undefined);
  return out;
}

const sameSnapshot = (a: Snapshot | undefined, b: Snapshot | undefined) => (a && b ? !changedFields(a, b).length : a === b);
const sameChange = (a: Change, b: Change) => a.kind === b.kind && sameSnapshot(a.old, b.old) && sameSnapshot(a.now, b.now);

/** Neue Unterschiede einarbeiten und Vergangenes vergessen. seenAt: bis dahin ist alles angesehen. */
export function mergeChanges(log: Changes, diff: Change[], seenAt: number, now: number): Changes {
  const out: Changes = {};
  for (const c of Object.values(log)) if (endOf(c) > now) out[c.guid] = c;
  for (const c of diff) {
    const prev = out[c.guid];
    delete out[c.guid];
    // Noch nicht angesehen → weiter mit dem Stand vergleichen, den man kannte
    const unseen = prev && prev.at > seenAt;
    const merged = classify(c.guid, unseen ? prev.old : c.old, c.now, c.at, c.favorite || (prev?.favorite ?? false));
    if (!merged) continue;
    // Schon bekannt und unverändert → Zeitpunkt behalten, sonst gälte sie wieder als neu
    if (prev && sameChange(prev, merged)) merged.at = prev.at;
    out[c.guid] = merged;
  }
  return out;
}

export type Counts = Record<Kind, number>;
export function countKinds(list: Pick<Change, "kind">[]): Counts {
  const n: Counts = { new: 0, changed: 0, removed: 0 };
  for (const c of list) n[c.kind]++;
  return n;
}
