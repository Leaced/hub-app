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
 * Ablauf beim Öffnen: erst alles aktualisieren (Fahrplan, Hub-Events, Nachrichten), dann genau
 * einmal entscheiden, ob es etwas zu melden gibt. Sonst käme für jede Quelle ein eigenes Popup.
 * Bei schlechtem Netz zählt nach dieser Zeit, was bis dahin bekannt ist.
 */
const MAX_WAIT_MS = 25_000;
let waiting = false;
let opening = 0;

/** App gestartet oder aus dem Hintergrund zurück; update = laufende Aktualisierung */
export function appOpened(update: Promise<unknown>): void {
  const id = ++opening;
  waiting = true;
  const decide = () => {
    if (id !== opening || !waiting) return;
    waiting = false;
    popup.news = document.visibilityState === "visible" ? pendingNews() : null;
  };
  update.then(decide, decide);
  setTimeout(decide, MAX_WAIT_MS);
}

/** Sagt gleich das Popup, was sonst eine Benachrichtigung sagen würde? */
export const popupExpected = (): boolean => settings.notifyPopup && waiting && document.visibilityState === "visible";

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

export const isFavorite = (c: Change) => c.favorite || favorites.ids.includes(c.guid);

/** Offene Meldungen nach den Einstellungen; null = nichts zu melden */
function pendingNews(): News | null {
  if (!settings.notifyPopup || !loggedIn()) return null;
  const all = settings.notifyScheduleChanges;
  const changes =
    changeLog.eventId === getEvent(settings.eventId).id && (all || settings.notifyFavoriteChanges)
      ? Object.values(changeLog.changes).filter((c) => c.at > changeLog.ackAt && (all || isFavorite(c)))
      : [];
  const messages = settings.notifyMessages ? inbox.unreadIds.filter((id) => !ackedMessages.includes(id)).length : 0;
  return changes.length || messages ? { changes, favoritesOnly: !all, messages } : null;
}

/** Popup geschlossen oder benutzt: dieselben Meldungen nicht noch einmal zeigen */
export function closePopup(): void {
  popup.news = null;
  void acknowledge();
  ackedMessages = [...new Set([...inbox.unreadIds, ...ackedMessages])].slice(0, 500);
  try {
    localStorage.setItem(LS_MESSAGES, JSON.stringify(ackedMessages));
  } catch {
    /* egal */
  }
}
