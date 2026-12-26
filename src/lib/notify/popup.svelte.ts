/**
 * Popup in der App: Änderungen und Nachrichten, die man noch nicht kennt – beim Öffnen und
 * während der Nutzung.
 *
 * Es gelten dieselben Anlässe wie für Benachrichtigungen (Einstellungen → Benachrichtigen):
 * Favoriten, ganzer Fahrplan, Nachrichten. Angezeigt wird es von ChangesPopup.svelte.
 */
import { loggedIn, settings } from "$lib/core/settings.svelte";
import { inbox } from "$lib/messages/store.svelte";
import { dismissChanges, openChanges } from "$lib/schedule/changes.svelte";
import type { Change } from "$lib/schedule/changes";

export interface News {
  changes: Change[];
  favoritesOnly: boolean;
  messages: number;
}
/** Was das Popup gerade zeigt, null = geschlossen */
class Popup {
  news = $state.raw<News | null>(null);
}
export const popup = new Popup();

/**
 * Erst alles aktualisieren (Fahrplan, Hub-Events, Nachrichten), dann einmal entscheiden, ob es
 * etwas zu melden gibt. Sonst käme für jede Quelle ein eigenes Popup. Bei schlechtem Netz zählt
 * nach dieser Zeit, was bis dahin bekannt ist.
 */
const MAX_WAIT_MS = 25_000;
let waiting = false;
let current = 0;

/** App geöffnet oder zurückgeholt; update = laufende Aktualisierung */
export function announceAfter(update: Promise<unknown>): void {
  const id = ++current;
  waiting = true;
  const decide = () => {
    if (id !== current || !waiting) return;
    waiting = false;
    popup.news = document.visibilityState === "visible" ? pendingNews() : null;
  };
  update.then(decide, decide);
  setTimeout(decide, MAX_WAIT_MS);
}

/** Neues während der Nutzung; wird gerade ohnehin gewartet, ist es dort schon mit drin. */
export function newsArrived(update: Promise<unknown>): void {
  if (!waiting) announceAfter(update);
}

/** Meldet das Popup, was sonst eine Benachrichtigung melden würde? */
export const popupActive = (): boolean => settings.notifyPopup && document.visibilityState === "visible";

const LS_MESSAGES = "hub-companion-popup-messages";
function readAcked(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(LS_MESSAGES) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
let ackedMessages = readAcked();

/** Offene Meldungen nach den Einstellungen; null = nichts zu melden */
function pendingNews(): News | null {
  if (!settings.notifyPopup || !loggedIn()) return null;
  const changes = openChanges();
  const messages = settings.notifyMessages ? inbox.unreadIds.filter((id) => !ackedMessages.includes(id)).length : 0;
  return changes.length || messages ? { changes, favoritesOnly: !settings.notifyScheduleChanges, messages } : null;
}

/** Offenes Popup auf den neuen Stand bringen (öffnet keins) */
function update(): void {
  if (popup.news) popup.news = pendingNews();
}

/** Nachrichten gesehen oder bestätigt: nicht noch einmal melden */
export function messagesSeen(): void {
  ackedMessages = [...new Set([...inbox.unreadIds, ...ackedMessages])].slice(0, 500);
  try {
    localStorage.setItem(LS_MESSAGES, JSON.stringify(ackedMessages));
  } catch {
    /* egal */
  }
  update();
}

/** Seite „Änderungen“ zeigt diese Änderungen */
export function changesSeen(changes: Change[]): void {
  void dismissChanges(changes);
  update();
}

/** Mit „OK“ geschlossen */
export function closePopup(): void {
  const seen = popup.news?.changes ?? [];
  popup.news = null;
  void dismissChanges(seen);
  messagesSeen();
}
