/** Bezeichnungen wie im Hub (core/locale/de|en/LC_MESSAGES/django.po), damit die App vertraut klingt. */
import type { Text } from "$lib/core/i18n";

/** Art einer Veranstaltung mit Symbol, wie die Marken im Hub (events/detail.html.j2) */
export const EVENT_KIND: Record<string, { label: Text; icon: string }> = {
  official: { label: { de: "offiziell", en: "official" }, icon: "star-fill" },
  assembly: { label: { de: "Assembly-Event", en: "Assembly event" }, icon: "person-arms-up" },
  sos: { label: { de: "Self-organized Session", en: "Self-organized session" }, icon: "person-video3" },
  lightning: { label: { de: "Lightning Talk", en: "Lightning talk" }, icon: "lightning-fill" },
};

/** Kurzform für Filter-Chips */
export const EVENT_KIND_SHORT: Record<string, Text> = {
  official: { de: "Offiziell", en: "Official" },
  assembly: { de: "Assemblies", en: "Assemblies" },
  sos: { de: "Self-organized", en: "Self-organized" },
  lightning: { de: "Lightning Talks", en: "Lightning talks" },
};

export const ROOM_TYPE: Record<string, Text> = {
  building: { de: "Gebäude", en: "building" },
  lecturehall: { de: "Vorlesungssaal", en: "lecture hall" },
  stage: { de: "Bühne", en: "stage" },
  workshop: { de: "Workshop", en: "workshop room" },
  outside: { de: "draußen", en: "outside" },
  online: { de: "online", en: "online" },
  other: { de: "andere", en: "other" },
};

export const ROOM_RECORDING: Record<string, Text> = {
  record_by_default: { de: "Veranstaltungen in diesem Raum werden standardmäßig aufgezeichnet", en: "Events in this room are recorded by default" },
  not_recorded_by_default: { de: "Veranstaltungen in diesem Raum werden standardmäßig nicht aufgezeichnet", en: "Events in this room are not recorded by default" },
  recording_forbidden: { de: "Veranstaltungen in diesem Raum dürfen nicht aufgezeichnet werden", en: "Events in this room may not be recorded" },
  recording_not_possible: { de: "Veranstaltungen in diesem Raum können nicht aufgezeichnet werden", en: "Events in this room cannot be recorded" },
  unknown: { de: "Es ist unklar, ob Veranstaltungen aufgezeichnet werden können", en: "It is unclear whether events can be recorded" },
};

export const ROOM_RECORDING_ICON: Record<string, string> = {
  record_by_default: "record-circle",
  not_recorded_by_default: "camera-video-off",
  recording_forbidden: "slash-circle",
  recording_not_possible: "camera-video-off",
  unknown: "question-circle",
};

/** Sichtbarkeit eines eigenen Badges (core/choices/user.py: UserBadgeVisibility, Texte aus core/locale) */
export const BADGE_VISIBILITY: Record<string, Text> = {
  public: { de: "öffentlich", en: "public" },
  friends: { de: "nur Freunde", en: "friends only" },
  club: { de: "nur Personen die das Badge auch haben", en: "others having this badge" },
  clubANDfriends: { de: "nur Freunde und solche Personen, die das Badge ebenfalls haben", en: "friends and others having this badge" },
  private: { de: "niemand", en: "private" },
};
