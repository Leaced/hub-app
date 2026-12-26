/** Aufbereitetes Fahrplan-Modell der App (unabhängig vom Quellformat). */

export interface Person {
  name: string;
  /** Kennung in der Adresse der Profilseite im Hub, "" = unbekannt */
  slug: string;
  /** Benutzername (nur aus der Hub-API), "" = unbekannt */
  username: string;
  avatar: string;
  bio: string;
}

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
  persons: Person[];
  url: string;
  links: { url: string; title: string }[];
  /** Herkunft: schedule.json oder nur aus der Events-API des Hubs */
  source?: "schedule" | "hub";
  /** Art laut Hub: official, assembly, sos, lightning (leer = unbekannt) */
  kind?: string;
  /** Wird aufgezeichnet? undefined = unbekannt */
  recorded?: boolean;
  /** Freitext-Ort (Events ohne Raum) */
  location?: string;
  /** Assembly, die den Eintrag veranstaltet (Hub-ID) */
  assemblyId?: string;
  /** Raum-ID im Hub */
  roomId?: string;
  /** Ende wie vom Hub geliefert (nur bei Hub-Events; für Änderungs-Fingerabdrücke) */
  end?: string;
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
