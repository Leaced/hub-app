/** Aufbereitetes Fahrplan-Modell der App (unabhängig vom Quellformat). */
import type { InterpretationType, ParticipantRole } from "$lib/api/types";

export interface Person {
  name: string;
  // Kennungen, "" = unbekannt. Die guid führt zum Profil (/profiles/) und steht in Fahrplan und API.
  guid: string;
  /** Kurzcode aus /profile/CODE/ */
  code: string;
  /** aus /user/<slug>/ (ältere Hub-Versionen) */
  slug: string;
  /** Hub-Konto, nur wenn die Person es öffentlich verknüpft hat */
  username: string;
  avatar: string;
  bio: string;
  /** Rolle bei dieser Veranstaltung, "" = unbekannt (Vortragende) */
  role: ParticipantRole | "";
  /** Freitext zur Person bei dieser Veranstaltung */
  title: string;
}

/** Live-Übersetzung eines Eintrags */
export interface Interpretation {
  /** BCP 47, z. B. „en“ oder „gsg“ (Deutsche Gebärdensprache) */
  language: string;
  type: InterpretationType;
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
  /** Kürzel, die Hauptsprache zuerst: „de, en“ */
  language: string;
  interpretations?: Interpretation[];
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
  /** Tags aus dem Hub */
  tags?: string[];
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
