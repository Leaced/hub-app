/**
 * Typen der Hub-API v2 (abgeleitet aus src/apiv2/schemas im Hub-Code).
 * Nur die Felder, die die App nutzt – die API liefert mehr.
 */

export interface Translated {
  preferred: string;
  de: string;
  en: string;
}

export interface Image {
  url: string;
  width?: number | null;
  height?: number | null;
}

export interface Paginated<T> {
  data: T[];
  pagination: { page: number; page_size: number; total: number };
}

export interface DataWrapper<T> {
  data: T;
}

/** Links an Assemblies, Projekten, Räumen und Profilen (für die Anzeige: webLinks() in links.ts) */
export interface Link {
  link_type?: string | null;
  link: string;
  name?: string | null;
}

export interface Assembly {
  id: string;
  slug: string;
  name: string;
  state?: string;
  is_official?: boolean;
  assembly_location?: string | null;
  public_contact?: string | null;
  description?: Translated | null;
  tags?: string[];
  links?: Link[];
  assembly_link?: string | null;
  parent_id?: string | null;
  banner_image?: Image | null;
  favorited?: boolean | null;
}

export interface BadgeCategory {
  name: string;
  slug: string;
  symbol?: string | null;
  description?: Translated | null;
}

export interface Badge {
  id: string;
  name: string;
  /** Name eines Bootstrap-Icons. */
  symbol?: string | null;
  location?: string | null;
  state?: string;
  assembly_id: string;
  category?: BadgeCategory | null;
  description?: Translated | null;
  image?: Image | null;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  location?: string | null;
  assembly_id?: string | null;
  description?: Translated | null;
  tags?: string[];
  links?: Link[];
  banner_image?: Image | null;
  favorited?: boolean | null;
}

export interface ApiErrorItem {
  status?: string;
  code?: string;
  title?: string;
  detail?: string;
}

// --- weitere Endpunkte (Hub-Code: src/apiv2/schemas) ------------------------------

export interface Conference {
  id: string;
  slug: string;
  name: string;
  start: string | null;
  end: string | null;
  registration_deadline?: string | null;
  /** URL des Logos (SVG) */
  logo: string | null;
}

/** /metanav/ – Dienste rund um die Veranstaltung, mit SVG-Grafiken */
export interface MetaNavItem {
  id: number | string;
  slug: string;
  title_de: string;
  title_en: string;
  enabled: boolean;
  url: string;
  /** SVG-Quelltext für helle Designs */
  graphic_light: string;
  /** SVG-Quelltext für dunkle Designs (leer = hell benutzen) */
  graphic_dark: string | null;
}

export type RoomType = "building" | "lecturehall" | "stage" | "workshop" | "outside" | "online" | "other";
export type RoomRecordingState = "record_by_default" | "not_recorded_by_default" | "recording_forbidden" | "recording_not_possible" | "unknown";

export interface Room {
  id: string;
  name: string;
  slug: string;
  is_official: boolean;
  room_type: RoomType;
  capacity: number | null;
  recording_state: RoomRecordingState;
  description?: Translated | null;
  tags?: string[];
  links?: Link[];
  assembly_id?: string | null;
  banner_image?: Image | null;
}

export interface Track {
  id: number;
  name: string;
  slug?: string;
  color?: string | null;
}

export type EventKind = "official" | "assembly" | "sos" | "lightning";

export interface HubEvent {
  id: string;
  slug: string;
  kind: EventKind;
  name: string;
  location?: string | null;
  abstract?: string | null;
  streaming?: string | boolean | null;
  schedule_start: string | null;
  schedule_end: string | null;
  track_id?: number | null;
  assembly_id?: string | null;
  room_id?: string | null;
  description?: Translated | null;
  tags?: string[];
  /** ältere Hub-Versionen: nur Vortragende, ohne guid */
  speakers?: Participant[];
  /** alle öffentlich Beteiligten, nach Rolle geordnet */
  participants?: Participant[];
  favorited?: boolean | null;
  /** die Hauptsprache zuerst */
  languages?: Language[];
  /** „de, en“ – entfällt nach dem 40C3, nur noch Rückfall für ältere Hub-Versionen */
  language?: string | null;
  interpretations?: { language: string; type: InterpretationType }[];
}

export type ParticipantRole = "SPEAKER" | "HOST" | "MODERATOR" | "CONTRIBUTOR" | "GUEST";

export interface Participant {
  /** wie in schedule.json; führt zum Profil */
  guid?: string | null;
  /** nur, wenn die Person ihr Konto öffentlich mit dem Profil verknüpft hat */
  username?: string | null;
  display_name?: string | null;
  primary_role?: ParticipantRole | null;
  /** Freitext zur Person bei dieser Veranstaltung */
  title?: string | null;
}

export type InterpretationType = "audio" | "video" | "onsite";

export interface Language {
  /** BCP 47, z. B. „de“, „pt-BR“ oder „gsg“ */
  tag: string;
  is_sign_language?: boolean;
  name?: Translated | null;
}

/** Öffentliches Profil einer beteiligten Person (/profiles/), unabhängig vom Hub-Konto */
export interface Profile {
  /** Kurzcode in der Adresse der Profilseite: /profile/CODE/ */
  code: string;
  guid: string;
  display_name: string;
  pronouns?: string | null;
  biography?: string | null;
  avatar?: Image | null;
  links?: Link[];
  username?: string | null;
  participations?: { event_id: string; primary_role?: ParticipantRole | null; title?: string | null }[];
}

export interface HubUser {
  slug: string;
  pronouns?: string | null;
  status?: string | null;
  avatar?: Image | null;
  display_name: string;
  description?: Translated | null;
}

export interface Message {
  id: string;
  timestamp: string;
  in_reply_to?: string | null;
  subject: string;
  body: string;
  sender: { username: string } | null;
  recipient: { username: string };
  read: boolean | null;
  has_responded?: boolean | null;
}
