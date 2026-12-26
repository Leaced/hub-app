/**
 * Ergänzt den Fahrplan (schedule.json) um Events aus der Hub-API (/events/):
 * Self-organized Sessions, Assembly-Events und Events ohne Raum, die in schedule.json fehlen.
 * Einträge aus schedule.json haben Vorrang; gleiche IDs werden nur um Art/Ort/Raum ergänzt.
 */
import type { HubEvent, Room, Track } from "$lib/api/types";
import type { Person, Schedule, ScheduleDay, Session } from "./types";

export interface MergeContext {
  rooms: Room[];
  tracks: Track[];
  /** Basis für Links zur Event-Seite, z. B. https://…/hub/de */
  hubUi: string;
  pick: (t: { preferred?: string; de?: string; en?: string } | null | undefined) => string;
  /** Rückfall, wenn es (noch) keine schedule.json gibt */
  fallback: { title: string; acronym: string; start: string; end: string; timeZone: string };
}

const DAY_MS = 86_400_000;

/**
 * Feld aus der API sicher als Text: Ältere Hub-Versionen (z. B. 39C3) liefern manche Felder
 * als Übersetzungsobjekt oder Liste statt als String. Nie eine Ausnahme werfen.
 */
export function text(v: unknown, pick?: MergeContext["pick"]): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return v.map((x) => text(x, pick)).filter(Boolean).join(", ");
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (pick && ("preferred" in o || "de" in o || "en" in o)) return pick(o as Parameters<MergeContext["pick"]>[0]);
    for (const k of ["preferred", "en", "de", "name", "tag", "display_name", "username"]) if (typeof o[k] === "string") return o[k] as string;
  }
  return "";
}

/** Tage aus Start-/Enddatum, Tageswechsel um 06:00 Uhr Ortszeit (+01:00 im Dezember). */
export function fallbackDays(start: string, end: string): ScheduleDay[] {
  const days: ScheduleDay[] = [];
  const first = Date.parse(`${start}T06:00:00+01:00`);
  const last = Date.parse(`${end}T06:00:00+01:00`);
  for (let i = 0, t = first; t <= last; i++, t += DAY_MS) {
    days.push({ index: i, date: new Date(t + 3_600_000).toISOString().slice(0, 10), startMs: t, endMs: t + DAY_MS });
  }
  return days;
}

/** Ohne Angabe am Eintrag gilt die Vorgabe des Raums (wie im Hub, api/schedule.py). */
function recordedInRoom(room: Room | undefined): boolean | undefined {
  if (room?.recording_state === "record_by_default") return true;
  return room && room.recording_state !== "unknown" ? false : undefined;
}

function hubPersons(e: HubEvent): Person[] {
  return (Array.isArray(e.speakers) ? e.speakers : [])
    .map((p) => ({ name: text(p?.display_name) || text(p?.username), slug: "", username: text(p?.username), avatar: "", bio: "" }))
    .filter((p) => p.name);
}

/** Der Fahrplan kennt Text und Bild, der Hub den Benutzernamen (für Profil und Nachrichten) */
function mergePersons(own: Person[], hub: Person[]): Person[] {
  if (!own.length) return hub;
  return own.map((p) => ({ ...p, username: hub.find((h) => h.name === p.name)?.username ?? "" }));
}

/** Seite des Events im Hub, "" = Slug unbekannt */
const eventUrl = (e: HubEvent, ctx: MergeContext) => (typeof e.slug === "string" && e.slug ? `${ctx.hubUi}/event/${encodeURIComponent(e.slug)}/` : "");

export function hubEventToSession(e: HubEvent, days: ScheduleDay[], ctx: MergeContext): Session | null {
  if (!e || typeof e.id !== "string" || typeof e.schedule_start !== "string") return null;
  const startMs = Date.parse(e.schedule_start);
  if (!Number.isFinite(startMs)) return null;
  const endParsed = typeof e.schedule_end === "string" ? Date.parse(e.schedule_end) : NaN;
  const endMs = Number.isFinite(endParsed) && endParsed > startMs ? endParsed : startMs;
  const day =
    days.find((d) => startMs >= d.startMs && startMs < d.endMs)?.index ??
    (days.length ? Math.max(0, Math.floor((startMs - days[0].startMs) / DAY_MS)) : 0);
  const room = e.room_id ? ctx.rooms.find((r) => r.id === e.room_id) : undefined;
  const track = e.track_id != null ? ctx.tracks.find((t) => t.id === e.track_id) : undefined;
  return {
    guid: e.id,
    title: text(e.name, ctx.pick) || "?",
    subtitle: "",
    start: e.schedule_start,
    startMs,
    endMs,
    durationMin: Math.round((endMs - startMs) / 60_000),
    day,
    room: room?.name ?? "",
    track: track?.name ?? "",
    type: "",
    language: text(e.language),
    abstract: text(e.abstract, ctx.pick),
    description: text(e.description, ctx.pick),
    persons: hubPersons(e),
    url: eventUrl(e, ctx),
    links: [],
    source: "hub",
    kind: e.kind,
    recorded: recordedInRoom(room),
    location: text(e.location, ctx.pick),
    roomId: typeof e.room_id === "string" ? e.room_id : undefined,
    assemblyId: typeof e.assembly_id === "string" ? e.assembly_id : undefined,
    end: text(e.schedule_end),
  };
}

export function mergeSchedule(json: Schedule | null, events: HubEvent[], ctx: MergeContext): Schedule | null {
  if (!json && !events.length) return null;
  const base: Schedule = json ?? {
    title: ctx.fallback.title,
    acronym: ctx.fallback.acronym,
    version: "",
    timeZone: ctx.fallback.timeZone,
    days: fallbackDays(ctx.fallback.start, ctx.fallback.end),
    rooms: [],
    tracks: [],
    sessions: [],
  };
  const byId = new Map((Array.isArray(events) ? events : []).filter((e) => e && typeof e.id === "string").map((e) => [e.id, e]));
  const sessions: Session[] = base.sessions.map((s) => {
    const e = byId.get(s.guid);
    if (!e) return s;
    byId.delete(s.guid);
    const room = e.room_id ? ctx.rooms.find((r) => r.id === e.room_id) : undefined;
    return { ...s, url: s.url || eventUrl(e, ctx), persons: mergePersons(s.persons, hubPersons(e)), kind: e.kind, recorded: s.recorded ?? recordedInRoom(room), location: s.location || text(e.location, ctx.pick), roomId: typeof e.room_id === "string" ? e.room_id : undefined, assemblyId: typeof e.assembly_id === "string" ? e.assembly_id : undefined };
  });
  for (const e of byId.values()) {
    const s = hubEventToSession(e, base.days, ctx);
    if (s) sessions.push(s);
  }
  // Ohne Doppelte: Vor dem Update gespeicherte Fahrpläne können noch welche enthalten
  const rooms = [...new Set(base.rooms)];
  for (const s of sessions) if (s.room && !rooms.includes(s.room)) rooms.push(s.room);
  sessions.sort((a, b) => a.startMs - b.startMs || rooms.indexOf(a.room) - rooms.indexOf(b.room));
  return { ...base, rooms, sessions };
}
