/**
 * Fahrplan-Änderungen der gewählten Veranstaltung, die man noch nicht kennt (offline in IndexedDB).
 *
 * Gemerkt wird nur, worüber man informiert werden will (Einstellungen → Benachrichtigen). Eine
 * Änderung bleibt, bis sie auf der Seite „Änderungen“ zu sehen war oder im Popup mit „OK“
 * bestätigt wurde – danach ist sie weg.
 */
import { getEvent } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { settings } from "$lib/core/settings.svelte";
import { idbGet, idbSet } from "$lib/storage/idb";
import { mergeChanges, type Change, type Changes, type Counts } from "./changes";
import { favorites } from "./sync.svelte";

class ChangeLog {
  eventId = $state("");
  changes = $state.raw<Changes>({});
}
const changeLog = new ChangeLog();

const keyOf = (eventId: string) => `__unseen__:${eventId}`;

export const isFavorite = (c: Change) => c.favorite || favorites.ids.includes(c.guid);
const wanted = (c: Change) => settings.notifyScheduleChanges || (settings.notifyFavoriteChanges && isFavorite(c));

/** Alle Änderungen, die man noch nicht angesehen hat */
export const openChanges = (): Change[] =>
  changeLog.eventId === getEvent(settings.eventId).id ? Object.values(changeLog.changes).filter(wanted) : [];

let loading: { id: string; done: Promise<void> } | null = null;

export function loadChanges(eventId: string): Promise<void> {
  if (loading?.id === eventId) return loading.done;
  const done = (async () => {
    const stored = await idbGet<Changes>("schedules", keyOf(eventId)).catch(() => undefined);
    if (loading?.id !== eventId) return; // inzwischen andere Veranstaltung
    changeLog.eventId = eventId;
    // „Neu“ und schon Favorit: Fehlmeldung einer älteren Version (siehe diffSessions)
    const valid = Object.fromEntries(Object.entries(stored ?? {}).filter(([, c]) => !(c.kind === "new" && c.favorite)));
    changeLog.changes = mergeChanges(valid, [], Date.now());
  })();
  loading = { id: eventId, done };
  return done;
}

const save = () => idbSet("schedules", keyOf(changeLog.eventId), changeLog.changes).catch(() => {});

export async function recordChanges(eventId: string, diff: Change[]): Promise<void> {
  if (!diff.length) return;
  await loadChanges(eventId);
  if (changeLog.eventId !== eventId) return;
  // Schon Gemerktes immer fortschreiben, damit sich Hin und Zurück aufheben
  const relevant = diff.filter((c) => wanted(c) || changeLog.changes[c.guid]);
  changeLog.changes = mergeChanges(changeLog.changes, relevant, Date.now());
  await save();
}

/** Angesehen oder bestätigt. Was sich seit der Anzeige noch einmal geändert hat, bleibt offen. */
export async function dismissChanges(seen: Change[]): Promise<void> {
  const done = new Set(seen);
  changeLog.changes = Object.fromEntries(Object.entries(changeLog.changes).filter(([, c]) => !done.has(c)));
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
