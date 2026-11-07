/** Aufbereitetes Fahrplan-Modell der App (unabhängig vom Quellformat). */

export interface Session {
  guid: string;
  title: string;
  subtitle: string;
  /** ISO-Zeitpunkt mit Zeitzone, z. B. 2026-12-27T10:30:00+01:00 */
  start: string;
  /** Millisekunden seit 1970 – zum Sortieren/Vergleichen */
  startMs: number;
  endMs: number;
  durationMin: number;
  /** Index des Congress-Tags (0-basiert) */
  day: number;
  room: string;
  track: string;
  type: string;
  language: string;
  abstract: string;
  description: string;
  persons: string[];
  url: string;
  links: { url: string; title: string }[];
}

export interface ScheduleDay {
  index: number;
  date: string;
  startMs: number;
  endMs: number;
}

export interface Schedule {
  title: string;
  acronym: string;
  version: string;
  timeZone: string;
  days: ScheduleDay[];
  rooms: string[];
  tracks: { name: string; color?: string }[];
  sessions: Session[];
}
