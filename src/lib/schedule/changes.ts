/**
 * Vergleich zweier Fahrplanstände (rein, testbar): neu, geändert (Zeit, Ort, Titel), entfallen.
 *
 * Gemerkt wird je Eintrag eine Änderung (changes.svelte.ts), bis sie angesehen ist. Bis dahin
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
function classify(guid: string, old: Snapshot | undefined, now: Snapshot | undefined, favorite: boolean): Change | null {
  if (!old && !now) return null;
  if (!old) return { guid, kind: "new", favorite, now };
  if (!now) return { guid, kind: "removed", favorite, old };
  return changedFields(old, now).length ? { guid, kind: "changed", favorite, old, now } : null;
}

/**
 * Unterschiede zwischen zwei Ständen. Schon Vergangenes zählt nicht. Ein leerer Stand ist fast
 * immer ein Fehler beim Abruf und gilt nicht als „alles entfällt“ bzw. „alles neu“.
 */
export function diffSessions(before: Session[], after: Session[], favorites: ReadonlySet<string>, time: number): Change[] {
  if (!before.length || !after.length) return [];
  const old = new Map(before.map((s) => [s.guid, s]));
  const out: Change[] = [];
  const add = (guid: string, o?: Session, n?: Session) => {
    const c = classify(guid, o && snapshot(o), n && snapshot(n), favorites.has(guid));
    if (c && endOf(c) > time) out.push(c);
  };
  for (const s of after) {
    add(s.guid, old.get(s.guid), s);
    old.delete(s.guid);
  }
  for (const s of old.values()) add(s.guid, s, undefined);
  return out;
}

/** Neue Unterschiede in die noch nicht angesehenen einarbeiten und Vergangenes vergessen. */
export function mergeChanges(log: Changes, diff: Change[], now: number): Changes {
  const out: Changes = {};
  for (const c of Object.values(log)) if (endOf(c) > now) out[c.guid] = c;
  for (const c of diff) {
    const prev = out[c.guid];
    delete out[c.guid];
    const merged = classify(c.guid, prev ? prev.old : c.old, c.now, c.favorite || (prev?.favorite ?? false));
    if (merged) out[c.guid] = merged;
  }
  return out;
}

export type Counts = Record<Kind, number>;
export function countKinds(list: Pick<Change, "kind">[]): Counts {
  const n: Counts = { new: 0, changed: 0, removed: 0 };
  for (const c of list) n[c.kind]++;
  return n;
}
