/**
 * Liest schedule.json im c3voc/frab-Format (https://c3voc.de/schedule/schema.json),
 * so wie Hub und Fahrplan-App es nutzen. Tolerant gegenüber fehlenden Feldern.
 */
import { isUuid } from "./persons";
import type { Person, Schedule, ScheduleDay, Session } from "./types";

type Json = Record<string, any>;

const str = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));

/** "01:30" oder "1:30:00" → Minuten */
export function durationToMinutes(v: unknown): number {
  const m = str(v).match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}

function parsePerson(p: Json | null): Person {
  // Profil im Hub: …/hub/profile/<code>/, früher …/hub/user/<slug>/; andere Fahrpläne verlinken irgendwohin
  const page = str(p?.url).match(/\/hub\/(?:[a-z]{2}\/)?(user|profile)\/([^/?#]+)\/?$/);
  return {
    name: str(p?.public_name || p?.name || p?.full_public_name),
    guid: isUuid(str(p?.guid)) ? str(p?.guid).toLowerCase() : "",
    code: page?.[1] === "profile" ? page[2] : "",
    slug: page?.[1] === "user" ? page[2] : "",
    username: "",
    avatar: /^https:\/\//.test(str(p?.avatar)) ? str(p?.avatar) : "",
    bio: str(p?.biography),
    role: "",
    title: "",
  };
}

function parseEvent(e: Json, day: number, fallbackRoom: string): Session | null {
  const guid = str(e.guid || e.id);
  const start = str(e.date);
  const startMs = Date.parse(start);
  if (!guid || !Number.isFinite(startMs)) return null;
  const durationMin = durationToMinutes(e.duration);
  const persons = Array.isArray(e.persons)
    ? e.persons.map(parsePerson).filter((p: Person) => p.name)
    : [];
  const links = Array.isArray(e.links)
    ? e.links
        .map((l: Json) => ({ url: str(l?.url), title: str(l?.title) }))
        .filter((l: { url: string }) => /^https?:\/\//.test(l.url))
    : [];
  return {
    guid,
    title: str(e.title) || "?",
    subtitle: str(e.subtitle),
    start,
    startMs,
    endMs: startMs + durationMin * 60_000,
    durationMin,
    day,
    room: str(e.room) || fallbackRoom,
    track: str(e.track),
    type: str(e.type),
    language: str(e.language),
    abstract: str(e.abstract),
    description: str(e.description),
    persons,
    url: /^https?:\/\//.test(str(e.url)) ? str(e.url) : "",
    links,
    // do_not_record: true = nein, false = ja, null = unbekannt
    recorded: typeof e.do_not_record === "boolean" ? !e.do_not_record : undefined,
    source: "schedule",
  };
}

export function parseSchedule(raw: unknown): Schedule {
  const root = (raw as Json)?.schedule;
  if (!root || typeof root !== "object") throw new Error("Kein gültiger Fahrplan (schedule fehlt)");
  const conf: Json = root.conference ?? {};
  const rawDays: Json[] = conf.days ?? root.days ?? [];

  const days: ScheduleDay[] = [];
  const sessions: Session[] = [];
  const seen = new Set<string>();
  const rooms = new Set<string>();

  for (const d of rawDays) {
    const index = Number(d.index ?? days.length);
    days.push({
      index,
      date: str(d.date),
      startMs: Date.parse(str(d.day_start)) || Date.parse(str(d.date)),
      endMs: Date.parse(str(d.day_end)) || Date.parse(str(d.date)) + 86_400_000,
    });
    for (const [roomName, events] of Object.entries((d.rooms ?? {}) as Record<string, Json[]>)) {
      rooms.add(roomName);
      for (const e of events ?? []) {
        const s = parseEvent(e, index, roomName);
        if (s && !seen.has(s.guid)) {
          seen.add(s.guid);
          sessions.push(s);
        }
      }
    }
  }

  // Raum-Reihenfolge wie in conference.rooms, unbekannte hinten anhängen. Namen können dort
  // mehrfach vorkommen (verschiedene Räume, gleicher Name) – der Fahrplan kennt nur Namen.
  const order: string[] = [...new Set<string>(Array.isArray(conf.rooms) ? conf.rooms.map((r: Json) => str(r?.name)).filter(Boolean) : [])];
  const roomList = [...order.filter((r) => rooms.has(r)), ...[...rooms].filter((r) => !order.includes(r)).sort()];

  sessions.sort((a, b) => a.startMs - b.startMs || roomList.indexOf(a.room) - roomList.indexOf(b.room));

  return {
    title: str(conf.title),
    acronym: str(conf.acronym),
    version: str(root.version),
    timeZone: str(conf.time_zone_name) || "Europe/Berlin",
    days: days.sort((a, b) => a.index - b.index),
    rooms: roomList,
    tracks: Array.isArray(conf.tracks)
      ? conf.tracks.map((t: Json) => ({ name: str(t?.name), color: str(t?.color) || undefined })).filter((t: { name: string }) => t.name)
      : [],
    sessions,
  };
}
