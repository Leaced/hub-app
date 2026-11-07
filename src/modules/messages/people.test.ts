import { describe, expect, it, vi } from "vitest";
import { lookupPerson, matchPeople, type Person } from "./people";

const getUser = vi.hoisted(() => vi.fn());
vi.mock("$lib/api/hub", () => ({ getUser, listMessages: vi.fn(async () => []) }));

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

describe("lookupPerson", () => {
  it("merkt Treffer 1 Stunde, Fehlanzeigen nur 1 Minute", async () => {
    getUser.mockRejectedValueOnce(new Error("404"));
    expect(await lookupPerson("neueperson")).toBeNull();
    getUser.mockResolvedValue({ display_name: "Neu" });
    // innerhalb einer Minute: noch der alte Stand, keine neue Anfrage
    expect(await lookupPerson("neueperson", Date.now() + 30_000)).toBeNull();
    expect(getUser).toHaveBeenCalledTimes(1);
    // nach einer Minute: neue Anfrage findet die frisch registrierte Person
    expect(await lookupPerson("neueperson", Date.now() + 61_000)).toMatchObject({ name: "Neu" });
    expect(getUser).toHaveBeenCalledTimes(2);
    expect(await lookupPerson("NeuePerson", Date.now() + 30 * 60_000)).toMatchObject({ name: "Neu" });
    expect(getUser).toHaveBeenCalledTimes(2);
  });
});
