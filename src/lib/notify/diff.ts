/**
 * Erkennt Änderungen an favorisierten Einträgen zwischen zwei Fahrplanständen.
 * Der Fingerabdruck ist bewusst einfach, damit der Android-Hintergrunddienst
 * (ScheduleWatchWorker.kt) ihn identisch berechnen kann:
 *   "<date wie im JSON>|<Dauer in Minuten>|<Raum>|<Titel>"
 */
import type { Schedule, Session } from "$lib/schedule/types";

export const fingerprint = (s: Pick<Session, "start" | "durationMin" | "room" | "title">) =>
  `${s.start}|${s.durationMin}|${s.room}|${s.title}`;

export type ChangeKind = "time" | "room" | "title" | "removed";

export interface FavoriteChange {
  guid: string;
  title: string;
  kinds: ChangeKind[];
  session?: Session;
}

export function favoriteFingerprints(schedule: Schedule, favIds: string[]): Record<string, string> {
  const fav = new Set(favIds);
  const out: Record<string, string> = {};
  // Nur Einträge aus schedule.json: Der Android-Hintergrunddienst kennt nur diese Quelle.
  for (const s of schedule.sessions) if (fav.has(s.guid) && s.source !== "hub") out[s.guid] = fingerprint(s);
  return out;
}

export function diffFavorites(before: Record<string, string>, schedule: Schedule): FavoriteChange[] {
  const byGuid = new Map(schedule.sessions.map((s) => [s.guid, s]));
  const changes: FavoriteChange[] = [];
  for (const [guid, oldFp] of Object.entries(before)) {
    const s = byGuid.get(guid);
    const [oStart, oDur, oRoom, ...oTitle] = oldFp.split("|");
    if (!s) {
      changes.push({ guid, title: oTitle.join("|"), kinds: ["removed"] });
      continue;
    }
    if (fingerprint(s) === oldFp) continue;
    const kinds: ChangeKind[] = [];
    if (s.start !== oStart || String(s.durationMin) !== oDur) kinds.push("time");
    if (s.room !== oRoom) kinds.push("room");
    if (s.title !== oTitle.join("|")) kinds.push("title");
    changes.push({ guid, title: s.title, kinds, session: s });
  }
  return changes;
}

/** Stabile, positive 31-Bit-ID für Benachrichtigungen aus einer guid. */
export function notificationId(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 1) || 1;
}
