/**
 * Persistente Einstellungen.
 *
 * In der App über das Tauri-Store-Plugin (JSON-Datei im App-Datenordner),
 * im Browser (npm run dev) über localStorage.
 *
 * Hinweis: API-Tokens liegen unverschlüsselt im App-Datenordner. Andere Apps
 * kommen unter Android dort nicht heran, unter Linux aber jeder Prozess deines Benutzers.
 */
import { AUTO_EVENT, getEvent } from "$lib/config/events";
import { isTauri } from "./platform";

export type Lang = "de" | "en";

export interface Settings {
  /** ID der Veranstaltung oder "auto" (= aktuelle laut Konfiguration). */
  eventId: string;
  /** Theme-ID oder "event" (= Standard-Design der Veranstaltung) oder "auto" (hell/dunkel nach System). */
  theme: string;
  /** Gewählte Sprache; "auto" = Systemsprache */
  language: "auto" | Lang;
  /** Tatsächlich benutzte Sprache (aus `language` abgeleitet, nicht selbst setzen). */
  lang: Lang;
  /** Schriftgröße relativ zur Standardgröße (1 = 100 %). */
  fontScale: number;
  /** Ansicht des Fahrplans */
  scheduleView: "list" | "calendar";
  /** Erinnerung so viele Minuten vor favorisierten Einträgen, 0 = aus. */
  reminderMinutes: number;
  /** Benachrichtigen, wenn sich ein Favorit ändert (Zeit, Raum, Titel, entfällt). */
  notifyFavoriteChanges: boolean;
  /** Benachrichtigen, wenn sich der Fahrplan ändert (neu, geändert, entfällt). */
  notifyScheduleChanges: boolean;
  /** Benachrichtigen bei neuen persönlichen Nachrichten. */
  notifyMessages: boolean;
  /** Diese Anlässe als Benachrichtigung des Systems melden */
  notifyPush: boolean;
  /** Diese Anlässe als Popup beim Öffnen der App melden */
  notifyPopup: boolean;
  /** Hintergrundprüfung (Android) alle N Minuten, 0 = aus. */
  backgroundMinutes: number;
  /** API-Token je Veranstaltung (jeder Congress hat seinen eigenen Hub). Ohne Token nur Anmeldung. */
  apiTokens: Record<string, string>;
}

const DEFAULTS: Settings = {
  eventId: AUTO_EVENT,
  theme: "event",
  language: "auto",
  lang: "en",
  fontScale: 1,
  scheduleView: "list",
  reminderMinutes: 10,
  notifyFavoriteChanges: true,
  notifyScheduleChanges: true,
  notifyMessages: true,
  notifyPush: true,
  notifyPopup: true,
  backgroundMinutes: 30,
  apiTokens: {},
};

// v2: Format ohne Migration geändert (Token je Veranstaltung, Sprache "auto").
const STORE_FILE = "settings-v2.json";
const LS_KEY = "hub-companion-settings-v2";

export const settings = $state<Settings>({ ...DEFAULTS });

let systemLang: Lang = "en";

/** Systemsprache: Tauri-OS-Plugin (zuverlässig auf Android/Linux), sonst Browser. */
async function detectSystemLang(): Promise<Lang> {
  let locales: string[] = [...(navigator.languages ?? []), navigator.language].filter(Boolean);
  if (isTauri()) {
    try {
      const os = await import("@tauri-apps/plugin-os");
      const loc = await os.locale();
      if (loc) locales = [loc, ...locales];
    } catch {
      /* Browser-Werte nehmen */
    }
  }
  for (const l of locales) {
    const code = l.toLowerCase().slice(0, 2);
    if (code === "de" || code === "en") return code;
  }
  return "en";
}

function resolveLang(): void {
  settings.lang = settings.language === "auto" ? systemLang : settings.language;
}

type StoreLike = { get<T>(k: string): Promise<T | undefined>; set(k: string, v: unknown): Promise<void>; save(): Promise<void> };
let store: StoreLike | null = null;

export async function loadSettings(): Promise<void> {
  let loaded: Partial<Settings> = {};
  systemLang = await detectSystemLang();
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
  delete (settings as Partial<Settings> & { setupSeen?: unknown }).setupSeen;
  resolveLang();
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

export async function updateSettings(patch: Partial<Omit<Settings, "lang">>): Promise<void> {
  Object.assign(settings, patch);
  resolveLang();
  await saveSettings();
}

/** API-Token der aktuell gewählten Veranstaltung (leer = keiner). */
export function currentToken(): string {
  return settings.apiTokens[getEvent(settings.eventId).id] ?? "";
}

export async function setToken(eventId: string, token: string): Promise<void> {
  const next = { ...settings.apiTokens };
  if (token.trim()) next[eventId] = token.trim();
  else delete next[eventId];
  await updateSettings({ apiTokens: next });
}

/** Angemeldet = für die gewählte Veranstaltung ist ein Token hinterlegt. Ohne Token gibt es nur die Anmeldung. */
export function loggedIn(): boolean {
  return !!currentToken();
}
