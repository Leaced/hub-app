/**
 * Benachrichtigungen über das Tauri-Plugin "notification".
 *
 * - Android: echte geplante Benachrichtigungen (AlarmManager), auch wenn die App zu ist.
 * - Linux/Desktop: Das Plugin kann dort nicht planen. Erinnerungen laufen über Timer,
 *   solange die App offen ist; sofortige Benachrichtigungen funktionieren normal.
 */
import { isMobile, isTauri } from "$lib/core/platform";
import { nativeAvailable, nativeCall } from "$lib/native/bridge";
import { notificationId } from "./diff";

type Plugin = typeof import("@tauri-apps/plugin-notification");
let plugin: Plugin | null = null;
let channelsReady = false;

export const CHANNEL_REMINDERS = "reminders";
export const CHANNEL_CHANGES = "changes";
export const CHANNEL_MESSAGES = "messages";

async function get(): Promise<Plugin | null> {
  if (!isTauri()) return null;
  if (!plugin) plugin = await import("@tauri-apps/plugin-notification");
  if (!channelsReady && (await isMobile())) {
    channelsReady = true;
    try {
      await plugin.createChannel({ id: CHANNEL_REMINDERS, name: "Erinnerungen / Reminders", importance: plugin.Importance.High });
      await plugin.createChannel({ id: CHANNEL_CHANGES, name: "Fahrplanänderungen / Schedule changes", importance: plugin.Importance.Default });
      await plugin.createChannel({ id: CHANNEL_MESSAGES, name: "Nachrichten / Messages", importance: plugin.Importance.Default });
    } catch {
      /* ältere Android-Versionen ohne Kanäle */
    }
  }
  return plugin;
}

/** Fragt bei Bedarf nach der Berechtigung. Gibt zurück, ob Benachrichtigungen erlaubt sind. */
export async function ensurePermission(ask = true): Promise<boolean> {
  const p = await get();
  if (!p) return typeof Notification !== "undefined" && Notification.permission === "granted";
  if (await p.isPermissionGranted()) return true;
  if (!ask) return false;
  return (await p.requestPermission()) === "granted";
}

/** Seiten, die eine Benachrichtigung beim Antippen öffnen darf (gleich in MainActivity.kt) */
export type NotifyRoute = "schedule/changes" | "schedule/changes/favorites" | "messages";

/**
 * Sofort melden. Gleicher key = ersetzt die vorige Meldung. route: Seite beim Antippen.
 * Android: über NativeBridge und damit genau wie die Hintergrundprüfung – gleiche IDs (keine
 * doppelten Meldungen) und dasselbe Verhalten beim Antippen, auch wenn die App beendet ist.
 */
export async function notifyNow(key: string, title: string, body: string, opts: { channel?: string; route?: NotifyRoute } = {}): Promise<void> {
  const channel = opts.channel ?? CHANNEL_CHANGES;
  if (nativeAvailable()) {
    await nativeCall("notify", { key, title, body, channel, route: opts.route ?? "" }).catch(() => {});
    return;
  }
  const id = notificationId(key);
  const p = await get();
  if (p) {
    if (await p.isPermissionGranted()) p.sendNotification({ id, title, body, channelId: channel });
  } else if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    const n = new Notification(title, { body, tag: String(id) });
    n.onclick = () => {
      window.focus();
      if (opts.route) location.hash = `#/${opts.route}`;
    };
  }
}

// --- geplante Erinnerungen --------------------------------------------------------

export interface Planned {
  id: number;
  at: number;
  title: string;
  body: string;
}

const STORE_KEY = "hub-companion-reminder-ids";
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function previousIds(): number[] {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/** Ersetzt alle bisher geplanten Erinnerungen durch die neue Liste. */
export async function replaceReminders(list: Planned[]): Promise<void> {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
  const p = await get();
  const mobile = await isMobile();
  const now = Date.now();
  const future = list.filter((x) => x.at > now + 5_000);

  if (p && mobile) {
    const old = previousIds();
    if (old.length) await p.cancel(old).catch(() => {});
    if (future.length && (await p.isPermissionGranted())) {
      for (const r of future) {
        p.sendNotification({
          id: r.id,
          title: r.title,
          body: r.body,
          channelId: CHANNEL_REMINDERS,
          schedule: p.Schedule.at(new Date(r.at), false, true),
        });
      }
    }
    localStorage.setItem(STORE_KEY, JSON.stringify(future.map((r) => r.id)));
    return;
  }

  // Desktop/Browser: Timer, solange die App offen ist (max. ~24 Tage Vorlauf)
  for (const r of future) {
    const delay = r.at - now;
    if (delay < 2 ** 31 - 1) timers.set(r.id, setTimeout(() => notifyNow(`rem:${r.id}`, r.title, r.body, { channel: CHANNEL_REMINDERS }), delay));
  }
}
