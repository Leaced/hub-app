/** Filter des Fahrplans (rein, testbar). Mehrere Werte je Gruppe = „eins davon“, Gruppen = „und“. */
import { splitLanguages } from "$lib/hub/languages";
import { isLightning } from "$lib/schedule/lightning";
import type { InterpretationType } from "$lib/api/types";
import type { Session } from "$lib/schedule/types";

export interface Filter {
  /** Nur Favoriten („Mein Fahrplan“) */
  favorites: boolean;
  /** official | assembly | sos | lightning */
  kinds: string[];
  tracks: string[];
  languages: string[];
  /** Live-Übersetzung in eine dieser Sprachen … */
  interpretations: string[];
  /** … und auf eine dieser Arten */
  interpretationTypes: InterpretationType[];
  recorded: "" | "yes" | "no";
  /** Raumname, NO_ROOM oder "" = alle */
  room: string;
}

/** Wert für „ohne Raum“ im Raum-Filter */
export const NO_ROOM = "__none__";

export const emptyFilter = (): Filter => ({ favorites: false, kinds: [], tracks: [], languages: [], interpretations: [], interpretationTypes: [], recorded: "", room: "" });

/** Einstiege aus dem Menü und aus Hub-Links: #/schedule/my, /sos, /lightning */
export const PRESETS: Record<string, Partial<Filter>> = {
  my: { favorites: true },
  sos: { kinds: ["sos"] },
  lightning: { kinds: ["lightning"] },
};
export const presetFilter = (entry: string): Filter => ({ ...emptyFilter(), ...(Object.hasOwn(PRESETS, entry) ? structuredClone(PRESETS[entry]) : {}) });

export const sameFilter = (a: Filter, b: Filter) => JSON.stringify(a) === JSON.stringify(b);

/** Zahl der gesetzten Filter (für den Knopf) */
export const filterCount = (f: Filter) =>
  Number(f.favorites) + f.kinds.length + f.tracks.length + f.languages.length + f.interpretations.length + f.interpretationTypes.length + Number(!!f.recorded) + Number(!!f.room);

/** Sprachen eines Eintrags: „de, en“ → ["de", "en"] */
export const languagesOf = (s: Pick<Session, "language">) => splitLanguages(s.language);

export function matchesFilter(s: Session, f: Filter, favorites: ReadonlySet<string>): boolean {
  if (f.favorites && !favorites.has(s.guid)) return false;
  if (f.kinds.length && !f.kinds.some((k) => (k === "lightning" ? isLightning(s) : s.kind === k))) return false;
  if (f.tracks.length && !f.tracks.includes(s.track)) return false;
  if (f.languages.length && !languagesOf(s).some((l) => f.languages.includes(l))) return false;
  if (
    (f.interpretations.length || f.interpretationTypes.length) &&
    !s.interpretations?.some(
      (i) => (!f.interpretations.length || f.interpretations.includes(i.language)) && (!f.interpretationTypes.length || f.interpretationTypes.includes(i.type)),
    )
  )
    return false;
  if (f.recorded === "yes" && s.recorded !== true) return false;
  // wie im Hub: Einträge ohne Raum und ohne Angabe zählen zu keiner der beiden Gruppen
  if (f.recorded === "no" && (s.recorded === true || (s.recorded === undefined && !s.room))) return false;
  if (f.room === NO_ROOM ? !!s.room : f.room && s.room !== f.room) return false;
  return true;
}
