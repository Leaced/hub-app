/** Ansichtszustand des Fahrplans – bleibt erhalten, wenn man in Details und zurück geht. */
export const view = $state({
  day: -1,
  room: "",
  query: "",
  onlyFavorites: false,
});
