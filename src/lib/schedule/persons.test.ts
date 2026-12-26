import { describe, expect, it } from "vitest";
import { findPerson } from "./persons";
import { parseSchedule } from "./parse";
import { mergeSchedule } from "./merge";
import type { HubEvent } from "$lib/api/types";

const H = "https://events.ccc.de/congress/2026/hub";
const event = (id: string, persons: unknown[]) => ({ guid: id, date: "2026-12-27T11:00:00+01:00", duration: "00:40", title: id, persons });
const json = (...events: object[]) => parseSchedule({ schedule: { conference: { days: [{ index: 1, date: "2026-12-27", rooms: { fork: events } }] } } });
const ctx = { rooms: [], tracks: [], hubUi: `${H}/de`, pick: () => "", fallback: { title: "", acronym: "", start: "2026-12-27", end: "2026-12-30", timeZone: "Europe/Berlin" } };
const hub = (id: string, speakers: HubEvent["speakers"]): HubEvent => ({ id, slug: id, kind: "official", name: id, schedule_start: "2026-12-27T11:00:00+01:00", schedule_end: null, speakers });

describe("Vortragende", () => {
  const ada = { public_name: "Ada", url: `${H}/user/ada-l/`, avatar: "https://events.ccc.de/a.png", biography: "Rechnet." };
  it("liest Kennung, Bild und Text aus schedule.json", () => {
    const [s] = json(event("a", [ada, { name: "Ohne Profil", url: "https://example.org/user/x/y", avatar: "/rel.png" }, null])).sessions;
    expect(s.persons).toEqual([
      { name: "Ada", slug: "ada-l", username: "", avatar: "https://events.ccc.de/a.png", bio: "Rechnet." },
      { name: "Ohne Profil", slug: "", username: "", avatar: "", bio: "" },
    ]);
  });
  it("ergänzt den Benutzernamen aus dem Hub und nimmt dessen Liste, wenn der Fahrplan keine hat", () => {
    const m = mergeSchedule(json(event("a", [ada]), event("b", [])), [hub("a", [{ username: "Ada_L", display_name: "Ada" }]), hub("b", [{ username: "Ada_L", display_name: "Ada" }])], ctx)!;
    expect(m.sessions.map((s) => s.persons.map((p) => p.username))).toEqual([["Ada_L"], ["Ada_L"]]);
    const found = findPerson(m.sessions, "ada_l")!;
    expect(found.sessions.map((s) => s.guid)).toEqual(["a", "b"]);
    expect(found.person).toMatchObject({ name: "Ada", bio: "Rechnet." });
    expect(findPerson(m.sessions, "ada-l")?.person.name).toBe("Ada");
    expect(findPerson(m.sessions, "")).toBeNull();
  });
});
