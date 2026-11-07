import { describe, expect, it } from "vitest";
import { matchPeople, type Person } from "./people";

const people: Person[] = [
  { username: "zebra", name: "Ada Lovelace", source: "messages" },
  { username: "adam", name: "", source: "messages" },
  { username: "ada", name: "", source: "messages" },
  { username: "nada", name: "Nadine", source: "messages" },
];

describe("matchPeople", () => {
  it("sortiert: exakt, Anfang Benutzername, Anfang Name, Teilwort", () => {
    expect(matchPeople(people, "ada").map((p) => p.username)).toEqual(["ada", "adam", "zebra", "nada"]);
  });
  it("ignoriert @ und leere Eingabe", () => {
    expect(matchPeople(people, "@nad").map((p) => p.username)).toEqual(["nada"]);
    expect(matchPeople(people, "  ")).toEqual([]);
  });
  it("begrenzt die Anzahl", () => {
    expect(matchPeople(people, "a", 2)).toHaveLength(2);
  });
});
