/** Ansichtszustand des Fahrplans – bleibt erhalten, wenn man in Details und zurück geht. */
import { emptyFilter, type Filter } from "./filter";

/** Tag-Auswahl „ab jetzt“ (bzw. alle Tage, wenn gerade nichts vorbei ist) */
export const ALL_DAYS = -1;

export const view = $state<{ eventId: string; entry: string | null; from: string; day: number; calDay: number; query: string; filter: Filter; limit: number; limitFor: string }>({
  eventId: "",
  /** Einstieg, mit dem die Filter gesetzt wurden ("" = Fahrplan, sonst my | sos | lightning), null = noch keiner */
  entry: null,
  /** Unterseite (z. B. changes), aus der ein Eintrag geöffnet wurde */
  from: "",
  day: ALL_DAYS,
  /** Tag im Kalender, wenn die Liste alle Tage zeigt (ALL_DAYS = heute) */
  calDay: ALL_DAYS,
  query: "",
  filter: emptyFilter(),
  /** So viele Einträge der Liste sind aufgebaut („Mehr anzeigen“) – und für welche Auswahl das gilt */
  limit: 0,
  limitFor: "",
});

/** Scroll-Position im Kalender (eigener Scrollbereich), für die Rückkehr aus einem Eintrag */
export const calendarScroll: {
  day: number;
  top: number;
  left: number;
  /** Höhe, an die der Kalender zuletzt selbst gesprungen ist; weicht top ab, wurde gescrollt */
  placed: number;
} = { day: Number.NaN, top: 0, left: 0, placed: 0 };
