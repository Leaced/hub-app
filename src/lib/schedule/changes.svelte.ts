/**
 * Gemerkte Fahrplan-Änderungen der gewählten Veranstaltung (offline in IndexedDB).
 *
 * Zwei Zeitstempel statt Marken je Eintrag:
 *  - seenAt: bis dahin auf der Seite „Änderungen“ angesehen
 *  - ackAt:  bis dahin im Popup beim Öffnen bestätigt (ChangesPopup.svelte)
 */
import { t } from "$lib/core/i18n";
import { idbGet, idbSet } from "$lib/storage/idb";
import { mergeChanges, type Change, type Changes, type Counts } from "./changes";

interface Stored {
  changes: Changes;
  seenAt: number;
  ackAt: number;
}

class ChangeLog {
  eventId = $state("");
  changes = $state.raw<Changes>({});
  seenAt = $state(0);
  ackAt = $state(0);
}
export const changeLog = new ChangeLog();

const keyOf = (eventId: string) => `__changes__:${eventId}`;

let loading: { id: string; done: Promise<void> } | null = null;

export function loadChanges(eventId: string): Promise<void> {
  if (loading?.id === eventId) return loading.done;
  const done = (async () => {
    const stored = await idbGet<Stored>("schedules", keyOf(eventId)).catch(() => undefined);
    if (loading?.id !== eventId) return; // inzwischen andere Veranstaltung
    changeLog.eventId = eventId;
    changeLog.changes = mergeChanges(stored?.changes ?? {}, [], 0, Date.now());
    changeLog.seenAt = stored?.seenAt ?? 0;
    changeLog.ackAt = stored?.ackAt ?? 0;
  })();
  loading = { id: eventId, done };
  return done;
}

async function save(): Promise<void> {
  const { changes, seenAt, ackAt } = changeLog;
  await idbSet("schedules", keyOf(changeLog.eventId), { changes, seenAt, ackAt } satisfies Stored).catch(() => {});
}

export async function recordChanges(eventId: string, diff: Change[]): Promise<void> {
  if (!diff.length) return;
  await loadChanges(eventId);
  if (changeLog.eventId !== eventId) return;
  changeLog.changes = mergeChanges(changeLog.changes, diff, changeLog.seenAt, Date.now());
  await save();
}

/** Seite „Änderungen“ geöffnet: alles gilt als angesehen (und damit auch als bestätigt). */
export async function markSeen(): Promise<void> {
  changeLog.seenAt = changeLog.ackAt = Date.now();
  await save();
}
/** Popup mit OK geschlossen: nicht noch einmal melden, auf der Seite aber weiter als neu zeigen. */
export async function acknowledge(): Promise<void> {
  changeLog.ackAt = Date.now();
  await save();
}

/** „2 neu, 9 geändert, 1 entfällt“ */
export function describeCounts(n: Counts): string {
  return [
    n.new && t({ de: `${n.new} neu`, en: `${n.new} new` }),
    n.changed && t({ de: `${n.changed} geändert`, en: `${n.changed} changed` }),
    n.removed && t({ de: `${n.removed} ${n.removed === 1 ? "entfällt" : "entfallen"}`, en: `${n.removed} cancelled` }),
  ]
    .filter(Boolean)
    .join(", ");
}
