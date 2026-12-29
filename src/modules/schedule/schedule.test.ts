import { describe, expect, it } from "vitest";
import type { Session } from "$lib/schedule/types";
import { buildCalendar } from "./calendar";
import { emptyFilter, matchesFilter, type Filter } from "./filter";

const at = (hm: string) => Date.parse(`2026-12-27T${hm}:00+01:00`);
const session = (guid: string, over: Partial<Session> = {}, from = "11:00", to = "11:40"): Session => ({
  guid, title: guid, subtitle: "", start: "", startMs: at(from), endMs: at(to), durationMin: 40, day: 1, room: "fork", track: "Science", type: "",
  language: "de", abstract: "", description: "", persons: [], url: "", links: [], kind: "official", ...over,
});
const ok = (s: Session, f: Partial<Filter>, favs: string[] = []) => matchesFilter(s, { ...emptyFilter(), ...f }, new Set(favs));

describe("matchesFilter", () => {
  it("mehrere Werte einer Gruppe sind „oder“, Gruppen sind „und“", () => {
    const s = session("a");
    expect(ok(s, { tracks: ["Science", "Hardware"] })).toBe(true);
    expect(ok(s, { tracks: ["Hardware"] })).toBe(false);
    expect(ok(s, { tracks: ["Science"], kinds: ["sos"] })).toBe(false);
    expect(ok(session("b", { language: "de, en" }), { languages: ["en"] })).toBe(true);
  });
  it("Live-Übersetzung: Sprache und Art müssen zur selben Übersetzung gehören", () => {
    const s = session("a", { interpretations: [{ language: "en", type: "audio" }, { language: "gsg", type: "onsite" }] });
    expect(ok(s, { interpretations: ["en"] })).toBe(true);
    expect(ok(s, { interpretations: ["fr", "gsg"] })).toBe(true);
    expect(ok(s, { interpretationTypes: ["onsite"] })).toBe(true);
    expect(ok(s, { interpretations: ["en"], interpretationTypes: ["onsite"] })).toBe(false);
    expect(ok(session("b"), { interpretations: ["en"] })).toBe(false);
  });
});

describe("buildCalendar", () => {
  it("Überschneidungen stehen nebeneinander, spätere Einträge wieder in voller Breite", () => {
    const c = buildCalendar([session("a", {}, "11:00", "12:00"), session("b", {}, "11:30", "12:30"), session("c", {}, "12:30", "13:00")], [])!;
    expect(c.rooms[0].items.map((i) => [i.s.guid, i.lane, i.lanes])).toEqual([["a", 0, 2], ["b", 1, 2], ["c", 0, 1]]);
  });
  it("ohne Einträge mit Raum gibt es keinen Kalender", () => {
    expect(buildCalendar([session("a", { room: "" })], [])).toBeNull();
  });
});
