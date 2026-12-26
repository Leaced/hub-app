/**
 * Erkennt Änderungen an favorisierten Einträgen zwischen zwei Fahrplanständen.
 * Der Fingerabdruck ist bewusst einfach, damit der Android-Hintergrunddienst
 * (ScheduleWatchWorker.kt) ihn identisch berechnen kann:
 *   "<date wie im JSON>|<Dauer in Minuten>|<Raum>|<Titel>"
 */
import type { Schedule, Session } from "$lib/schedule/types";

export const fingerprint = (s: Pick<Session, "start" | "durationMin" | "room" | "title">) =>
  `${s.start}|${s.durationMin}|${s.room}|${s.title}`;

/**
 * Fingerabdruck für Einträge, die nur im Hub stehen (z. B. Self-organized Sessions) –
 * gleich wie ScheduleWatchWorker.kt: "<schedule_start>|<schedule_end>|<room_id oder location>|<name>"
 */
export const hubFingerprint = (s: Pick<Session, "start" | "end" | "roomId" | "location" | "title">) =>
  `${s.start}|${s.end ?? ""}|${s.roomId || s.location || ""}|${s.title}`;

export function favoriteHubFingerprints(schedule: Schedule, favIds: string[]): Record<string, string> {
  const fav = new Set(favIds);
  const out: Record<string, string> = {};
  for (const s of schedule.sessions) if (fav.has(s.guid) && s.source === "hub") out[s.guid] = hubFingerprint(s);
  return out;
}

export function diffHubFavorites(before: Record<string, string>, schedule: Schedule): FavoriteChange[] {
  const byGuid = new Map(schedule.sessions.filter((s) => s.source === "hub").map((s) => [s.guid, s]));
  const changes: FavoriteChange[] = [];
  for (const [guid, oldFp] of Object.entries(before)) {
    const [oStart, oEnd, oRoom, ...oTitle] = oldFp.split("|");
    const s = byGuid.get(guid);
    if (!s) {
      changes.push({ guid, title: oTitle.join("|"), kinds: ["removed"] });
      continue;
    }
    if (hubFingerprint(s) === oldFp) continue;
    const kinds: ChangeKind[] = [];
    if (s.start !== oStart || (s.end ?? "") !== oEnd) kinds.push("time");
    if ((s.roomId || s.location || "") !== oRoom) kinds.push("room");
    if (s.title !== oTitle.join("|")) kinds.push("title");
    changes.push({ guid, title: s.title, kinds, session: s });
  }
  return changes;
}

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
  // Nur schedule.json: Entfällt ein Vortrag, steht er in den zwischengespeicherten Hub-Events
  // evtl. noch eine Weile – das wäre sonst eine falsche „Änderung“ statt „entfällt“.
  const byGuid = new Map(schedule.sessions.filter((s) => s.source !== "hub").map((s) => [s.guid, s]));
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
