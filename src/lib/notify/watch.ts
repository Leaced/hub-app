/**
 * Vergleichsbasis für Änderungs-Benachrichtigungen ("letzter bekannter Stand") und
 * Nachrichten-Zustand für die Hintergrundprüfung.
 *
 * Android: über NativeBridge in SharedPreferences – so nutzt ScheduleWatchWorker.kt dieselbe
 * Basis und es gibt keine doppelten Meldungen. Sonst: IndexedDB bzw. localStorage.
 */
import { nativeAvailable, nativeGet, nativeSet } from "$lib/native/bridge";
import { idbGet, idbSet } from "$lib/storage/idb";

export interface WatchState {
  eventId: string;
  scheduleUrls: string[];
  /** Basis der API v2 (für Hub-Events im Hintergrund) */
  apiV2: string;
  url?: string;
  etag?: string | null;
  version: string;
  /** Fingerabdrücke der Favoriten aus schedule.json (guid → fingerprint) */
  fps: Record<string, string>;
  /** Fingerabdrücke der Favoriten, die nur im Hub stehen (z. B. Self-organized Sessions) */
  hubFps: Record<string, string>;
  notifyFavoriteChanges: boolean;
  notifyScheduleChanges: boolean;
  lang: "de" | "en";
}

/**
 * Fingerabdrücke aller Einträge aus schedule.json, wie die App sie zuletzt geladen hat. Damit
 * zählt die Hintergrundprüfung, was sich seitdem geändert hat. known: Einträge, die die App bisher
 * nur aus der API kennt. Nur Android.
 */
export async function writeSnapshot(state: { eventId: string; url: string; known: string[]; all: Record<string, string> }): Promise<void> {
  if (nativeAvailable()) await nativeSet("snapshot", state).catch(() => {});
}

export interface MessagesWatch {
  enabled: boolean;
  /** nur für die Hintergrundprüfung; liegt in den App-privaten SharedPreferences */
  token: string;
  apiV2: string;
  lang: "de" | "en";
  /** bereits gemeldete/gesehene Nachrichten-IDs */
  seen: string[];
  initialized: boolean;
}

export async function readWatch(): Promise<WatchState | null> {
  try {
    if (nativeAvailable()) return await nativeGet<WatchState>("watch");
    return (await idbGet<WatchState>("schedules", "__watch__")) ?? null;
  } catch {
    return null;
  }
}

export async function writeWatch(state: WatchState): Promise<void> {
  const plain = JSON.parse(JSON.stringify(state)) as WatchState;
  try {
    if (nativeAvailable()) await nativeSet("watch", plain);
    else await idbSet("schedules", "__watch__", plain);
  } catch {
    /* ignorieren */
  }
}

const LS_MSG = "hub-companion-messages-watch";

export async function readMessagesWatch(): Promise<MessagesWatch | null> {
  try {
    if (nativeAvailable()) return await nativeGet<MessagesWatch>("messages");
    return JSON.parse(localStorage.getItem(LS_MSG) ?? "null");
  } catch {
    return null;
  }
}

export async function writeMessagesWatch(state: MessagesWatch): Promise<void> {
  try {
    if (nativeAvailable()) await nativeSet("messages", state);
    // ohne native Seite keinen Token zusätzlich speichern
    else localStorage.setItem(LS_MSG, JSON.stringify({ ...state, token: "" }));
  } catch {
    /* ignorieren */
  }
}
