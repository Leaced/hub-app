/**
 * Ergänzt den Fahrplan (schedule.json) um Events aus der Hub-API (/events/):
 * Self-organized Sessions, Assembly-Events und Events ohne Raum, die in schedule.json fehlen.
 * Einträge aus schedule.json haben Vorrang; gleiche IDs werden nur um Art/Ort/Raum ergänzt.
 */
import type { HubEvent, Room, Track } from "$lib/api/types";
import type { Schedule, ScheduleDay, Session } from "./types";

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

export function hubEventToSession(e: HubEvent, days: ScheduleDay[], ctx: MergeContext): Session | null {
  if (!e.schedule_start) return null;
  const startMs = Date.parse(e.schedule_start);
  if (!Number.isFinite(startMs)) return null;
  const endParsed = e.schedule_end ? Date.parse(e.schedule_end) : NaN;
  const endMs = Number.isFinite(endParsed) && endParsed > startMs ? endParsed : startMs;
  const day =
    days.find((d) => startMs >= d.startMs && startMs < d.endMs)?.index ??
    (days.length ? Math.max(0, Math.floor((startMs - days[0].startMs) / DAY_MS)) : 0);
  const room = e.room_id ? ctx.rooms.find((r) => r.id === e.room_id) : undefined;
  const track = e.track_id != null ? ctx.tracks.find((t) => t.id === e.track_id) : undefined;
  return {
    guid: e.id,
    title: e.name || "?",
    subtitle: "",
    start: e.schedule_start,
    startMs,
    endMs,
    durationMin: Math.round((endMs - startMs) / 60_000),
    day,
    room: room?.name ?? "",
    track: track?.name ?? "",
    type: "",
    language: e.language ?? "",
    abstract: e.abstract ?? "",
    description: ctx.pick(e.description),
    persons: (e.speakers ?? []).map((p) => p.display_name || p.username || "").filter(Boolean),
    url: e.slug ? `${ctx.hubUi}/event/${encodeURIComponent(e.slug)}/` : "",
    links: [],
    source: "hub",
    kind: e.kind,
    location: e.location ?? "",
    roomId: e.room_id ?? undefined,
    end: e.schedule_end ?? "",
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
  const byId = new Map(events.map((e) => [e.id, e]));
  const sessions: Session[] = base.sessions.map((s) => {
    const e = byId.get(s.guid);
    if (!e) return s;
    byId.delete(s.guid);
    return { ...s, kind: e.kind, location: s.location || e.location || "", roomId: e.room_id ?? undefined };
  });
  for (const e of byId.values()) {
    const s = hubEventToSession(e, base.days, ctx);
    if (s) sessions.push(s);
  }
  const rooms = [...base.rooms];
  for (const s of sessions) if (s.room && !rooms.includes(s.room)) rooms.push(s.room);
  sessions.sort((a, b) => a.startMs - b.startMs || rooms.indexOf(a.room) - rooms.indexOf(b.room));
  return { ...base, rooms, sessions };
}
