/**
 * Persistente Einstellungen.
 *
 * In der App über das Tauri-Store-Plugin (JSON-Datei im App-Datenordner),
 * im Browser (npm run dev) über localStorage.
 *
 * Hinweis: Der API-Token liegt unverschlüsselt im App-Datenordner. Andere Apps
 * kommen unter Android dort nicht heran, unter Linux aber jeder Prozess deines Benutzers.
 */
import { AUTO_EVENT } from "$lib/config/events";
import { isTauri } from "./platform";

export interface Settings {
  /** ID der Veranstaltung oder "auto" (= aktuelle laut Konfiguration). */
  eventId: string;
  /** Theme-ID oder "event" (= Standard-Design der Veranstaltung) oder "auto" (hell/dunkel nach System). */
  theme: string;
  lang: "de" | "en";
  /** Schriftgröße relativ zur Standardgröße (1 = 100 %). */
  fontScale: number;
  /** Erinnerung so viele Minuten vor favorisierten Einträgen, 0 = aus. */
  reminderMinutes: number;
  /** Benachrichtigen, wenn sich ein Favorit ändert (Zeit, Raum, Titel, entfällt). */
  notifyFavoriteChanges: boolean;
  /** Benachrichtigen, wenn eine neue Fahrplan-Version erscheint. */
  notifyScheduleChanges: boolean;
  apiToken: string;
}

const DEFAULTS: Settings = {
  eventId: AUTO_EVENT,
  theme: "event",
  lang: navigator.language?.startsWith("de") ? "de" : "en",
  fontScale: 1,
  reminderMinutes: 10,
  notifyFavoriteChanges: true,
  notifyScheduleChanges: true,
  apiToken: "",
};

const STORE_FILE = "settings.json";
const LS_KEY = "hub-companion-settings";

export const settings = $state<Settings>({ ...DEFAULTS });

type StoreLike = { get<T>(k: string): Promise<T | undefined>; set(k: string, v: unknown): Promise<void>; save(): Promise<void> };
let store: StoreLike | null = null;

export async function loadSettings(): Promise<void> {
  let loaded: Partial<Settings> = {};
  if (isTauri()) {
    const { load } = await import("@tauri-apps/plugin-store");
    store = (await load(STORE_FILE, { defaults: {}, autoSave: false })) as unknown as StoreLike;
    loaded = (await store.get<Partial<Settings>>("settings")) ?? {};
  } else {
    try {
      loaded = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}");
    } catch {
      loaded = {};
    }
  }
  Object.assign(settings, DEFAULTS, loaded);
}

export async function saveSettings(): Promise<void> {
  const snapshot = $state.snapshot(settings);
  if (store) {
    await store.set("settings", snapshot);
    await store.save();
  } else {
    localStorage.setItem(LS_KEY, JSON.stringify(snapshot));
  }
}

export async function updateSettings(patch: Partial<Settings>): Promise<void> {
  Object.assign(settings, patch);
  await saveSettings();
}
