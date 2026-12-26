/**
 * Kalender-Ansicht (rein, testbar), wie im Hub (plainui/views/utils.py:
 * organize_events_for_calendar): Räume als Spalten, Zeitraster in 30-Minuten-Schritten.
 */
import type { Session } from "$lib/schedule/types";

export interface CalendarItem {
  s: Session;
  /** Minuten ab Kalenderbeginn */
  top: number;
  height: number;
  /** Überschneidungen im selben Raum stehen nebeneinander */
  lane: number;
  lanes: number;
}
export interface Calendar {
  startMs: number;
  minutes: number;
  steps: number[];
  rooms: { name: string; items: CalendarItem[] }[];
}

const HOUR = 3_600_000;
export const STEP_MIN = 30;
/** Kürzere Einträge werden so hoch gezeichnet, dass man sie lesen und antippen kann */
export const MIN_ITEM_MIN = 20;

function layout(sessions: Session[], startMs: number): CalendarItem[] {
  const items = sessions
    .map((s) => {
      const top = Math.round((s.startMs - startMs) / 60_000);
      return { s, top, height: Math.max(Math.round((s.endMs - s.startMs) / 60_000), MIN_ITEM_MIN), lane: 0, lanes: 1 };
    })
    .sort((a, b) => a.top - b.top || b.height - a.height);
  let group: CalendarItem[] = [];
  let groupEnd = -1;
  let laneEnds: number[] = [];
  const close = () => {
    for (const i of group) i.lanes = laneEnds.length;
    group = [];
    laneEnds = [];
  };
  for (const i of items) {
    if (i.top >= groupEnd) close();
    let lane = laneEnds.findIndex((end) => end <= i.top);
    if (lane < 0) lane = laneEnds.length;
    laneEnds[lane] = i.top + i.height;
    i.lane = lane;
    group.push(i);
    groupEnd = Math.max(groupEnd, i.top + i.height);
  }
  close();
  return items;
}

/** null = nichts anzuzeigen. Einträge ohne Raum fehlen im Kalender (wie im Hub). */
export function buildCalendar(sessions: Session[], roomOrder: string[]): Calendar | null {
  const withRoom = sessions.filter((s) => s.room);
  if (!withRoom.length) return null;
  const startMs = Math.floor(Math.min(...withRoom.map((s) => s.startMs)) / HOUR) * HOUR;
  const endMs = Math.ceil(Math.max(...withRoom.map((s) => Math.max(s.endMs, s.startMs + MIN_ITEM_MIN * 60_000))) / HOUR) * HOUR;
  const minutes = (endMs - startMs) / 60_000;
  const byRoom = groupByRoom(withRoom);
  const rank = new Map(roomOrder.map((r, i) => [r, i]));
  const rooms = [...byRoom.entries()]
    .sort((a, b) => (rank.get(a[0]) ?? 1e6) - (rank.get(b[0]) ?? 1e6))
    .map(([name, list]) => ({ name, items: layout(list, startMs) }));
  const steps = Array.from({ length: minutes / STEP_MIN }, (_, i) => startMs + i * STEP_MIN * 60_000);
  return { startMs, minutes, steps, rooms };
}

function groupByRoom(list: Session[]): Map<string, Session[]> {
  const m = new Map<string, Session[]>();
  for (const s of list) {
    const room = m.get(s.room);
    if (room) room.push(s);
    else m.set(s.room, [s]);
  }
  return m;
}
