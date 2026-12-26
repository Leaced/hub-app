/**
 * Popup beim Öffnen der App: Was hat sich seit dem letzten Mal getan?
 *
 * Es gelten dieselben Anlässe wie für Benachrichtigungen (Einstellungen → Benachrichtigen):
 * Favoriten, ganzer Fahrplan, Nachrichten. Angezeigt wird es von ChangesPopup.svelte.
 */
import { getEvent } from "$lib/config/events";
import { loggedIn, settings } from "$lib/core/settings.svelte";
import { inbox } from "$lib/messages/store.svelte";
import { acknowledge, changeLog } from "$lib/schedule/changes.svelte";
import type { Change } from "$lib/schedule/changes";
import { favorites } from "$lib/schedule/sync.svelte";

/**
 * Der neue Fahrplan kommt erst einige Sekunden nach dem Öffnen aus dem Netz. So lange nach dem
 * Öffnen darf das Popup noch erscheinen; später würde es mitten in der Benutzung stören – dann
 * kommt stattdessen eine Benachrichtigung.
 */
const OPENING_MS = 60_000;
let openedAt = $state(Date.now());

/** App gestartet oder aus dem Hintergrund zurück */
export function appOpened(): void {
  openedAt = Date.now();
}
const opening = () => document.visibilityState === "visible" && Date.now() - openedAt < OPENING_MS;

/** Zeigt gleich das Popup, was sonst eine Benachrichtigung sagen würde? */
export const popupExpected = (): boolean => settings.notifyPopup && opening();

const LS_MESSAGES = "hub-companion-popup-messages";
function readAcked(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(LS_MESSAGES) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
let ackedMessages = $state.raw<string[]>(readAcked());

export const isFavorite = (c: Change) => c.favorite || favorites.ids.includes(c.guid);

/** Offene Meldungen nach den Einstellungen; null = nichts zu melden */
export function pendingNews(): { changes: Change[]; favoritesOnly: boolean; messages: number } | null {
  if (!settings.notifyPopup || !loggedIn()) return null;
  void openedAt; // beim nächsten Öffnen neu prüfen
  if (!opening()) return null;
  const all = settings.notifyScheduleChanges;
  const changes =
    changeLog.eventId === getEvent(settings.eventId).id && (all || settings.notifyFavoriteChanges)
      ? Object.values(changeLog.changes).filter((c) => c.at > changeLog.ackAt && (all || isFavorite(c)))
      : [];
  const messages = settings.notifyMessages ? inbox.unreadIds.filter((id) => !ackedMessages.includes(id)).length : 0;
  return changes.length || messages ? { changes, favoritesOnly: !all, messages } : null;
}

/** Popup geschlossen oder benutzt: dieselben Meldungen nicht noch einmal zeigen */
export function acknowledgeNews(): void {
  void acknowledge();
  ackedMessages = [...new Set([...inbox.unreadIds, ...ackedMessages])].slice(0, 500);
  try {
    localStorage.setItem(LS_MESSAGES, JSON.stringify(ackedMessages));
  } catch {
    /* egal */
  }
}
