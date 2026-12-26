/** Ansichtszustand des Fahrplans – bleibt erhalten, wenn man in Details und zurück geht. */
import { emptyFilter, type Filter } from "./filter";

/** Tag-Auswahl „ab jetzt“ (bzw. alle Tage, wenn gerade nichts vorbei ist) */
export const ALL_DAYS = -1;

export const view = $state<{ eventId: string; entry: string | null; from: "" | "changes"; day: number; query: string; filter: Filter }>({
  eventId: "",
  /** Einstieg, mit dem die Filter gesetzt wurden ("" = Fahrplan, sonst my | sos | lightning), null = noch keiner */
  entry: null,
  /** Unterseite, aus der ein Eintrag geöffnet wurde */
  from: "",
  day: ALL_DAYS,
  query: "",
  filter: emptyFilter(),
});
