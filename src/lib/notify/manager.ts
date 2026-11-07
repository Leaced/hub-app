/**
 * Erinnerungen und Benachrichtigungen – verbindet Fahrplan, Hub-Events, Favoriten, Nachrichten
 * und Einstellungen. Wird einmal in main.ts gestartet.
 *
 * Solange die App offen ist, prüft sie selbst (alle 15 Min. und beim Zurückkehren).
 * Auf Android übernimmt bei geschlossener App ScheduleWatchWorker.kt – beide nutzen dieselbe
 * Vergleichsbasis (watch.ts), daher gibt es keine doppelten Meldungen.
 */
import { getEvent } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { currentToken, settings } from "$lib/core/settings.svelte";
import { onNewMessages, refreshInbox } from "$lib/messages/store.svelte";
import { nativeAvailable, nativeCall } from "$lib/native/bridge";
import {
  favorites,
  getStoredSchedule,
  loadFavorites,
  loadSchedule,
  onFavoritesChanged,
  onHubEventsUpdated,
  onScheduleUpdated,
  scheduleUrls,
} from "$lib/schedule/sync.svelte";
import type { Schedule } from "$lib/schedule/types";
import {
  diffFavorites,
  diffHubFavorites,
  favoriteFingerprints,
  favoriteHubFingerprints,
  notificationId,
  type FavoriteChange,
} from "./diff";
import { CHANNEL_MESSAGES, ensurePermission, notifyNow, replaceReminders } from "./notify";
import { readMessagesWatch, readWatch, writeMessagesWatch, writeWatch } from "./watch";

const REFRESH_MS = 15 * 60 * 1000;
const ASKED_KEY = "hub-companion-notify-asked";

const fmtTime = (ms: number, tz: string) =>
  new Intl.DateTimeFormat(settings.lang === "de" ? "de-DE" : "en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit" }).format(ms);

const apiV2Of = (eventId: string) => {
  const ev = getEvent(eventId);
  return ev.apiBase + ev.apiV2Prefix;
};

function describe(c: FavoriteChange, tz: string): string {
  if (c.kinds.includes("removed")) return t({ de: "Entfällt oder wurde aus dem Fahrplan entfernt.", en: "Cancelled or removed from the schedule." });
  const s = c.session!;
  const parts: string[] = [];
  if (c.kinds.includes("time")) parts.push(t({ de: `Neue Zeit: ${fmtTime(s.startMs, tz)}`, en: `New time: ${fmtTime(s.startMs, tz)}` }));
  if (c.kinds.includes("room")) {
    const where = s.room || s.location || t({ de: "ohne Raum", en: "no room" });
    parts.push(t({ de: `Neuer Ort: ${where}`, en: `New location: ${where}` }));
  }
  if (c.kinds.includes("title")) parts.push(t({ de: "Titel geändert", en: "Title changed" }));
  return parts.join(" · ");
}

async function notifyChanges(changes: FavoriteChange[], favIds: string[], tz: string) {
  for (const c of changes) {
    if (!favIds.includes(c.guid)) continue;
    await notifyNow(notificationId("chg:" + c.guid), `${t({ de: "Geändert", en: "Changed" })}: ${c.title}`, describe(c, tz));
  }
}

async function saveBaseline(eventId: string, schedule: Schedule, favIds: string[], meta?: { etag: string | null; url: string }) {
  const prev = await readWatch();
  const keepMeta = prev && prev.eventId === eventId;
  await writeWatch({
    eventId,
    scheduleUrls: scheduleUrls(getEvent(eventId)),
    apiV2: apiV2Of(eventId),
    url: meta?.url ?? (keepMeta ? prev.url : undefined),
    etag: meta ? meta.etag : keepMeta ? prev.etag : null,
    version: schedule.version || (keepMeta ? prev.version : ""),
    fps: favoriteFingerprints(schedule, favIds),
    hubFps: favoriteHubFingerprints(schedule, favIds),
    notifyFavoriteChanges: settings.notifyFavoriteChanges,
    notifyScheduleChanges: settings.notifyScheduleChanges,
    lang: settings.lang,
  });
}

export async function rescheduleReminders(schedule: Schedule | null, favIds: string[]): Promise<void> {
  const lead = settings.reminderMinutes;
  if (!schedule || !lead) return replaceReminders([]);
  const fav = new Set(favIds);
  const tz = schedule.timeZone;
  await replaceReminders(
    schedule.sessions
      .filter((s) => fav.has(s.guid))
      .map((s) => ({
        id: notificationId("rem:" + s.guid),
        at: s.startMs - lead * 60_000,
        title: t({ de: `In ${lead} Min: ${s.title}`, en: `In ${lead} min: ${s.title}` }),
        body: `${fmtTime(s.startMs, tz)} · ${s.room || s.location || ""}`,
      })),
  );
}

/** schedule.json neu geladen: Favoriten-Änderungen und neue Version melden */
async function handleScheduleUpdate(eventId: string, schedule: Schedule, meta: { etag: string | null; url: string }) {
  if (getEvent(settings.eventId).id !== eventId) return;
  const favIds = favorites.eventId === eventId ? favorites.ids : [];
  const base = await readWatch();
  if (base && base.eventId === eventId) {
    if (settings.notifyFavoriteChanges) await notifyChanges(diffFavorites(base.fps ?? {}, schedule), favIds, schedule.timeZone);
    if (settings.notifyScheduleChanges && base.version && schedule.version && base.version !== schedule.version) {
      // feste ID: neue Meldung ersetzt die alte statt sich zu stapeln
      await notifyNow(
        notificationId("version:" + eventId),
        t({ de: "Fahrplan aktualisiert", en: "Schedule updated" }),
        t({ de: `Neue Version: ${schedule.version}`, en: `New version: ${schedule.version}` }),
      );
    }
  }
  await saveBaseline(eventId, schedule, favIds, meta);
  await rescheduleReminders(schedule, favIds);
}

/** Hub-Events neu eingemischt: Änderungen an favorisierten Self-organized Sessions u. a. melden */
async function handleHubUpdate(eventId: string, schedule: Schedule) {
  if (getEvent(settings.eventId).id !== eventId) return;
  const favIds = favorites.eventId === eventId ? favorites.ids : [];
  const base = await readWatch();
  if (base && base.eventId === eventId && settings.notifyFavoriteChanges) {
    await notifyChanges(diffHubFavorites(base.hubFps ?? {}, schedule), favIds, schedule.timeZone);
  }
  await saveBaseline(eventId, schedule, favIds);
  await rescheduleReminders(schedule, favIds);
}

async function handleFavoritesChanged(eventId: string, ids: string[]) {
  if (getEvent(settings.eventId).id !== eventId) return;
  const schedule = await getStoredSchedule(eventId);
  if (schedule) {
    await saveBaseline(eventId, schedule, ids);
    await rescheduleReminders(schedule, ids);
  }
  // Beim ersten Favoriten einmal nach der Erlaubnis fragen
  if (ids.length && (settings.reminderMinutes || settings.notifyFavoriteChanges) && !localStorage.getItem(ASKED_KEY)) {
    localStorage.setItem(ASKED_KEY, "1");
    await ensurePermission(true);
  }
}

/** Nachrichten-Zustand für die Hintergrundprüfung aktualisieren (Token nur in App-Speicher). */
async function syncMessagesWatch(): Promise<void> {
  const prev = await readMessagesWatch();
  const id = getEvent(settings.eventId).id;
  const token = currentToken();
  const sameAccount = prev && prev.token === token && prev.apiV2 === apiV2Of(id);
  await writeMessagesWatch({
    enabled: settings.notifyMessages && !!token,
    token,
    apiV2: apiV2Of(id),
    lang: settings.lang,
    seen: sameAccount ? prev.seen : [],
    initialized: sameAccount ? prev.initialized : false,
  });
}

/** Nach Änderung der Benachrichtigungs-Einstellungen oder des Tokens aufrufen. */
export async function applyNotificationSettings(): Promise<void> {
  const eventId = getEvent(settings.eventId).id;
  const schedule = await getStoredSchedule(eventId);
  const ids = favorites.eventId === eventId ? favorites.ids : [];
  if (schedule) await saveBaseline(eventId, schedule, ids);
  await rescheduleReminders(schedule, ids);
  await syncMessagesWatch();
  if (nativeAvailable()) await nativeCall("interval", { minutes: settings.backgroundMinutes }).catch(() => {});
  if (settings.reminderMinutes || settings.notifyFavoriteChanges || settings.notifyScheduleChanges || settings.notifyMessages) {
    await ensurePermission(true);
  }
}

let started = false;

export function initNotifications(): void {
  if (started) return;
  started = true;
  onScheduleUpdated((id, s, meta) => void handleScheduleUpdate(id, s, meta));
  onHubEventsUpdated((id, s) => void handleHubUpdate(id, s));
  onFavoritesChanged((id, ids) => void handleFavoritesChanged(id, ids));
  onNewMessages((msgs) => {
    if (!settings.notifyMessages) return;
    for (const m of msgs) {
      void notifyNow(notificationId("msg:" + m.id), t({ de: `Neue Nachricht von ${m.from}`, en: `New message from ${m.from}` }), m.subject, CHANNEL_MESSAGES);
    }
  });

  const refresh = () => {
    const id = getEvent(settings.eventId).id;
    if (favorites.eventId !== id) void loadFavorites(id);
    void loadSchedule(id);
    void syncMessagesWatch().then(() => refreshInbox());
  };
  refresh();
  setInterval(refresh, REFRESH_MS);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && refresh());
}
