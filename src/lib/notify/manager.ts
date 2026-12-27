/**
 * Erinnerungen und Benachrichtigungen – verbindet Fahrplan, Hub-Events, Favoriten, Nachrichten
 * und Einstellungen. Wird einmal in main.ts gestartet.
 *
 * Solange die App offen ist, prüft sie selbst (laufend und beim Zurückkehren).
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
  syncFavorites,
  type ScheduleDiff,
} from "$lib/schedule/sync.svelte";
import { countKinds, diffSessions, type Change } from "$lib/schedule/changes";
import { describeCounts, loadChanges, recordChanges } from "$lib/schedule/changes.svelte";
import type { Schedule } from "$lib/schedule/types";
import {
  diffFavorites,
  diffHubFavorites,
  favoriteFingerprints,
  favoriteHubFingerprints,
  fingerprint,
  notificationId,
  type FavoriteChange,
} from "./diff";
import { CHANNEL_MESSAGES, ensurePermission, notifyNow, replaceReminders } from "./notify";
import { announceAfter, newsArrived, popupActive } from "./popup.svelte";
import { readMessagesWatch, readWatch, writeMessagesWatch, writeSnapshot, writeWatch } from "./watch";

/** So oft wird nachgesehen; geladen wird nur, was älter als 15 Min. ist (sync.svelte.ts) */
const REFRESH_MS = 5 * 60 * 1000;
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
    await notifyNow("chg:" + c.guid, `${t({ de: "Geändert", en: "Changed" })}: ${c.title}`, describe(c, tz), {
      route: "schedule/changes",
    });
  }
}

/** Zuletzt übergebener Stand (Veranstaltung + Version), damit er nicht bei jedem Favoriten neu geschrieben wird */
let snapshotKey = "";

async function saveSnapshot(eventId: string, schedule: Schedule, url: string | undefined) {
  const sessions = schedule.sessions.filter((s) => s.source !== "hub");
  // Was die App schon aus der API kennt, ist nicht neu, wenn es später in schedule.json steht
  const known = schedule.sessions.filter((s) => s.source === "hub").map((s) => s.guid);
  const key = `${eventId}|${url}|${schedule.version}|${sessions.length}|${known.length}|${notificationId(known.join())}`;
  if (!url || !sessions.length || key === snapshotKey) return;
  snapshotKey = key;
  await writeSnapshot({ eventId, url, known, all: Object.fromEntries(sessions.map((s) => [s.guid, fingerprint(s)])) });
}

/** Fingerabdrücke übernehmen, die (evtl. von der Hintergrundprüfung) schon gemeldet sind; nur neue Favoriten ergänzen */
const keepKnown = (known: Record<string, string> | undefined, now: Record<string, string>) =>
  Object.fromEntries(Object.entries(now).map(([guid, fp]) => [guid, known?.[guid] ?? fp]));

/**
 * Vergleichsbasis speichern. fresh sagt, was gerade neu aus dem Netz kam: Nur das ersetzt den
 * gemeldeten Stand – sonst würde ein älterer Stand der App schon Gemeldetes erneut melden.
 */
async function saveBaseline(eventId: string, schedule: Schedule, favIds: string[], fresh: { json?: { etag: string | null; url: string }; hub?: boolean } = {}) {
  const meta = fresh.json;
  const prev = await readWatch();
  const keepMeta = prev && prev.eventId === eventId;
  const fps = favoriteFingerprints(schedule, favIds);
  const hubFps = favoriteHubFingerprints(schedule, favIds);
  const url = meta?.url ?? (keepMeta ? prev.url : undefined);
  await saveSnapshot(eventId, schedule, url);
  await writeWatch({
    eventId,
    scheduleUrls: scheduleUrls(getEvent(eventId)),
    apiV2: apiV2Of(eventId),
    url,
    etag: meta ? meta.etag : keepMeta ? prev.etag : null,
    version: meta || !keepMeta ? schedule.version : prev.version,
    fps: meta || !keepMeta ? fps : keepKnown(prev.fps, fps),
    hubFps: fresh.hub || !keepMeta ? hubFps : keepKnown(prev.hubFps, hubFps),
    // Die Hintergrundprüfung kennt nur Benachrichtigungen
    notifyFavoriteChanges: settings.notifyPush && settings.notifyFavoriteChanges,
    notifyScheduleChanges: settings.notifyPush && settings.notifyScheduleChanges,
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

/** Unterschiede für die Seite „Änderungen“ und das Popup merken. Gibt sie zurück. */
async function remember(eventId: string, diff: ScheduleDiff | null, favIds: string[]) {
  const changes = diff ? diffSessions(diff.before, diff.after, new Set(favIds), Date.now(), diff.unscheduled) : [];
  await recordChanges(eventId, changes);
  // Nicht darauf warten: loadSchedule wartet selbst auf diesen Zuhörer. Bis dahin ist alles da,
  // was gerade noch lädt (schedule.json und Hub-Events kommen nacheinander) → ein Popup statt zwei.
  if (changes.length) newsArrived(loadSchedule(eventId));
  return changes;
}

/** schedule.json neu geladen: Änderungen merken und melden */
async function handleScheduleUpdate(eventId: string, schedule: Schedule, meta: { etag: string | null; url: string }, diff: ScheduleDiff | null) {
  if (getEvent(settings.eventId).id !== eventId) return;
  const favIds = favorites.eventId === eventId ? favorites.ids : [];
  // App ist zu sehen → das Popup sagt dasselbe, keine Benachrichtigung zusätzlich
  const push = settings.notifyPush && !popupActive();
  const changes = await remember(eventId, diff, favIds);
  // Darauf wartet das Popup. Melden, Vergleichsbasis und Erinnerungen laufen danach weiter.
  void afterScheduleUpdate(eventId, schedule, meta, favIds, changes, push);
}

async function afterScheduleUpdate(
  eventId: string,
  schedule: Schedule,
  meta: { etag: string | null; url: string },
  favIds: string[],
  changes: Change[],
  push: boolean,
) {
  const base = await readWatch();
  if (base && base.eventId === eventId) {
    if (push && settings.notifyFavoriteChanges) await notifyChanges(diffFavorites(base.fps ?? {}, schedule), favIds, schedule.timeZone);
    // Version gleich = die Hintergrundprüfung hat diesen Stand schon gemeldet
    if (push && settings.notifyScheduleChanges && changes.length && (!schedule.version || base.version !== schedule.version)) {
      // fester Schlüssel: neue Meldung ersetzt die alte statt sich zu stapeln
      await notifyNow("version:" + eventId, t({ de: "Fahrplan aktualisiert", en: "Schedule updated" }), describeCounts(countKinds(changes)), {
        route: "schedule/changes",
      });
    }
  }
  await saveBaseline(eventId, schedule, favIds, { json: meta });
  await rescheduleReminders(schedule, favIds);
}

/** Hub-Events neu eingemischt: Änderungen an favorisierten Self-organized Sessions u. a. melden */
async function handleHubUpdate(eventId: string, schedule: Schedule, diff: ScheduleDiff | null) {
  if (getEvent(settings.eventId).id !== eventId) return;
  const favIds = favorites.eventId === eventId ? favorites.ids : [];
  const push = settings.notifyPush && !popupActive();
  await remember(eventId, diff, favIds);
  void afterHubUpdate(eventId, schedule, favIds, push);
}

async function afterHubUpdate(eventId: string, schedule: Schedule, favIds: string[], push: boolean) {
  const base = await readWatch();
  if (push && base && base.eventId === eventId && settings.notifyFavoriteChanges) {
    await notifyChanges(diffHubFavorites(base.hubFps ?? {}, schedule), favIds, schedule.timeZone);
  }
  await saveBaseline(eventId, schedule, favIds, { hub: true });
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
  if (ids.length && (settings.reminderMinutes || (settings.notifyPush && settings.notifyFavoriteChanges)) && !localStorage.getItem(ASKED_KEY)) {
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
    enabled: settings.notifyPush && settings.notifyMessages && !!token,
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
  if (nativeAvailable()) await nativeCall("interval", { minutes: settings.notifyPush ? settings.backgroundMinutes : 0 }).catch(() => {});
  if (settings.reminderMinutes || (settings.notifyPush && (settings.notifyFavoriteChanges || settings.notifyScheduleChanges || settings.notifyMessages))) {
    await ensurePermission(true);
  }
}

/** Kennt die Hintergrundprüfung schon einen neueren Fahrplan als die App? Dann sofort nachladen. */
async function backgroundAhead(eventId: string): Promise<boolean> {
  const [base, mine] = [await readWatch(), await getStoredSchedule(eventId)];
  return !!mine && base?.eventId === eventId && !!base.version && base.version !== mine.version;
}

let started = false;

export function initNotifications(): void {
  if (started) return;
  started = true;
  onScheduleUpdated((id, s, meta, diff) => handleScheduleUpdate(id, s, meta, diff));
  onHubEventsUpdated((id, s, diff) => handleHubUpdate(id, s, diff));
  onFavoritesChanged((id, ids) => void handleFavoritesChanged(id, ids));
  onNewMessages((msgs) => {
    if (settings.notifyMessages && popupActive()) return newsArrived(Promise.resolve());
    if (!settings.notifyPush || !settings.notifyMessages) return;
    for (const m of msgs) {
      void notifyNow("msg:" + m.id, t({ de: `Neue Nachricht von ${m.from}`, en: `New message from ${m.from}` }), m.subject, { channel: CHANNEL_MESSAGES, route: "messages" });
    }
  });

  /** Favoriten, die den Hub noch nicht erreicht haben, nachreichen */
  const retryFavorites = () => {
    if (favorites.eventId === getEvent(settings.eventId).id && favorites.syncError) void syncFavorites();
  };
  window.addEventListener("online", retryFavorites);

  /** Alles auffrischen; fertig, wenn auch die Änderungen verglichen und gemerkt sind */
  const refresh = async () => {
    const id = getEvent(settings.eventId).id;
    retryFavorites();
    const messages = syncMessagesWatch().then(() => refreshInbox());
    await Promise.allSettled([loadChanges(id), favorites.eventId !== id ? loadFavorites(id) : null]);
    await Promise.allSettled([backgroundAhead(id).then((ahead) => loadSchedule(id, ahead)), messages]);
  };
  announceAfter(refresh());
  setInterval(() => void refresh(), REFRESH_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    announceAfter(refresh());
  });
}
