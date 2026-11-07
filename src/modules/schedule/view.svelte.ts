/** Ansichtszustand des Fahrplans – bleibt erhalten, wenn man in Details und zurück geht. */
export const view = $state({
  day: -1,
  room: "",
  query: "",
  onlyFavorites: false,
  /** "" = alle, sonst official | assembly | sos | lightning */
  kind: "",
});

/** Wert für "ohne Raum" im Raum-Filter */
export const NO_ROOM = "__none__";
