import { describe, expect, it } from "vitest";
import { findPerson, personRoute, personsByRole, speakerNames } from "./persons";
import { parseSchedule } from "./parse";
import { mergeSchedule } from "./merge";
import type { HubEvent } from "$lib/api/types";

const H = "https://events.ccc.de/congress/2026/hub";
const event = (id: string, persons: unknown[]) => ({ guid: id, date: "2026-12-27T11:00:00+01:00", duration: "00:40", title: id, persons });
const json = (...events: object[]) => parseSchedule({ schedule: { conference: { days: [{ index: 1, date: "2026-12-27", rooms: { fork: events } }] } } });
const ctx = { rooms: [], tracks: [], hubUi: `${H}/de`, pick: () => "", fallback: { title: "", acronym: "", start: "2026-12-27", end: "2026-12-30", timeZone: "Europe/Berlin" } };
const hub = (id: string, speakers: HubEvent["speakers"]): HubEvent => ({ id, slug: id, kind: "official", name: id, schedule_start: "2026-12-27T11:00:00+01:00", schedule_end: null, speakers });

const empty = { guid: "", code: "", slug: "", username: "", avatar: "", bio: "", role: "", title: "" };

describe("Vortragende", () => {
  const ada = { public_name: "Ada", url: `${H}/user/ada-l/`, avatar: "https://events.ccc.de/a.png", biography: "Rechnet." };
  it("liest Kennung, Bild und Text aus schedule.json", () => {
    const [s] = json(event("a", [ada, { name: "Ohne Profil", url: "https://example.org/user/x/y", avatar: "/rel.png" }, null])).sessions;
    expect(s.persons).toEqual([
      { ...empty, name: "Ada", slug: "ada-l", avatar: "https://events.ccc.de/a.png", bio: "Rechnet." },
      { ...empty, name: "Ohne Profil" },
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

  const G = "0f7d0b92-1660-4734-bdc2-af95b62001b9";
  const G2 = "1f7d0b92-1660-4734-bdc2-af95b62001b9";
  const part = (guid: string, display_name: string, primary_role: "SPEAKER" | "MODERATOR", title = "") => ({ guid, display_name, primary_role, title, username: null });

  it("40C3: guid und Kurzcode statt Benutzername, Rollen aus dem Hub", () => {
    const own = json(event("a", [{ guid: G.toUpperCase(), public_name: "Ada L.", url: `${H}/de/profile/ABC12/`, biography: "Rechnet." }]));
    expect(own.sessions[0].persons[0]).toMatchObject({ guid: G, code: "ABC12", slug: "" });
    const participants = [part(G, "Ada", "SPEAKER"), part(G2, "Grace", "MODERATOR", "Herald")];
    const [s] = mergeSchedule(own, [{ ...hub("a", [participants[0]]), participants }], ctx)!.sessions;
    expect(s.persons).toMatchObject([
      { name: "Ada", guid: G, code: "ABC12", bio: "Rechnet.", role: "SPEAKER" },
      { name: "Grace", guid: G2, role: "MODERATOR", title: "Herald" },
    ]);
    expect(personsByRole(s).map((g) => [g.role, g.persons.length])).toEqual([["SPEAKER", 1], ["MODERATOR", 1]]);
    expect(speakerNames(s)).toEqual(["Ada"]);
    expect(findPerson([s], "abc12")?.person.name).toBe("Ada");
  });
  it("wählt die beste bekannte Kennung für den Link", () => {
    const p = { ...empty, name: "Ada", role: "" as const };
    expect(personRoute({ ...p, guid: G, username: "ada" })).toEqual(["users", G]);
    expect(personRoute({ ...p, username: "ada", slug: "x" })).toEqual(["users", "ada"]);
    expect(personRoute({ ...p, code: "ABC12" })).toEqual(["users", "profile", "ABC12"]);
    expect(personRoute(p)).toBeNull();
  });
});
