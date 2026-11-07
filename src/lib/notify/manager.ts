/**
 * Erinnerungen und Änderungs-Benachrichtigungen – verbindet Fahrplan, Favoriten und
 * Einstellungen mit den Benachrichtigungen. Wird einmal in main.ts gestartet.
 */
import { getEvent } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { settings } from "$lib/core/settings.svelte";
import {
  favorites,
  getStoredSchedule,
  loadFavorites,
  loadSchedule,
  onFavoritesChanged,
  onScheduleUpdated,
  scheduleUrls,
} from "$lib/schedule/sync.svelte";
import type { Schedule } from "$lib/schedule/types";
import { diffFavorites, favoriteFingerprints, notificationId, type FavoriteChange } from "./diff";
import { ensurePermission, notifyNow, replaceReminders } from "./notify";
import { readWatch, writeWatch } from "./watch";
import { onNewMessages, refreshInbox } from "$lib/messages/store.svelte";

const REFRESH_MS = 15 * 60 * 1000;
const ASKED_KEY = "hub-companion-notify-asked";

const fmtTime = (ms: number, tz: string) =>
  new Intl.DateTimeFormat(settings.lang === "de" ? "de-DE" : "en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit" }).format(ms);

function describe(c: FavoriteChange, tz: string): string {
  if (c.kinds.includes("removed")) return t({ de: "Entfällt oder wurde aus dem Fahrplan entfernt.", en: "Cancelled or removed from the schedule." });
  const s = c.session!;
  const parts: string[] = [];
  if (c.kinds.includes("time")) parts.push(t({ de: `Neue Zeit: ${fmtTime(s.startMs, tz)}`, en: `New time: ${fmtTime(s.startMs, tz)}` }));
  if (c.kinds.includes("room")) parts.push(t({ de: `Neuer Raum: ${s.room}`, en: `New room: ${s.room}` }));
  if (c.kinds.includes("title")) parts.push(t({ de: "Titel geändert", en: "Title changed" }));
  return parts.join(" · ");
}

async function saveBaseline(eventId: string, schedule: Schedule, favIds: string[], meta?: { etag: string | null; url: string }) {
  const prev = await readWatch();
  const keepMeta = prev && prev.eventId === eventId;
  await writeWatch({
    eventId,
    scheduleUrls: scheduleUrls(getEvent(eventId)),
    url: meta?.url ?? (keepMeta ? prev.url : undefined),
    etag: meta ? meta.etag : keepMeta ? prev.etag : null,
    version: schedule.version,
    fps: favoriteFingerprints(schedule, favIds),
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
        body: `${fmtTime(s.startMs, tz)} · ${s.room}`,
      })),
  );
}

async function handleScheduleUpdate(eventId: string, schedule: Schedule, meta: { etag: string | null; url: string }) {
  if (getEvent(settings.eventId).id !== eventId) return;
  const favIds = favorites.eventId === eventId ? favorites.ids : [];
  const base = await readWatch();
  if (base && base.eventId === eventId) {
    if (settings.notifyFavoriteChanges) {
      for (const c of diffFavorites(base.fps, schedule)) {
        if (!favIds.includes(c.guid)) continue;
        await notifyNow(notificationId("chg:" + c.guid), `${t({ de: "Geändert", en: "Changed" })}: ${c.title}`, describe(c, schedule.timeZone));
      }
    }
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

/** Nach Änderung der Benachrichtigungs-Einstellungen aufrufen. */
export async function applyNotificationSettings(): Promise<void> {
  const eventId = getEvent(settings.eventId).id;
  const schedule = await getStoredSchedule(eventId);
  const ids = favorites.eventId === eventId ? favorites.ids : [];
  if (schedule) await saveBaseline(eventId, schedule, ids);
  await rescheduleReminders(schedule, ids);
  if (settings.reminderMinutes || settings.notifyFavoriteChanges || settings.notifyScheduleChanges) await ensurePermission(true);
}

let started = false;

export function initNotifications(): void {
  if (started) return;
  started = true;
  onScheduleUpdated((id, s, meta) => void handleScheduleUpdate(id, s, meta));
  onFavoritesChanged((id, ids) => void handleFavoritesChanged(id, ids));
  onNewMessages((msgs) => {
    for (const m of msgs) {
      void notifyNow(
        notificationId("msg:" + m.id),
        t({ de: `Neue Nachricht von ${m.from}`, en: `New message from ${m.from}` }),
        m.subject,
      );
    }
  });

  const refresh = () => {
    const id = getEvent(settings.eventId).id;
    if (favorites.eventId !== id) void loadFavorites(id);
    void loadSchedule(id);
    void refreshInbox();
  };
  refresh();
  setInterval(refresh, REFRESH_MS);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && refresh());
}
