import { describe, expect, it } from "vitest";
import type { Session } from "$lib/schedule/types";
import { buildCalendar } from "./calendar";
import { emptyFilter, filterCount, matchesFilter, NO_ROOM, presetFilter, sameFilter, type Filter } from "./filter";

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
  it("Aufzeichnung: unbekannt zählt nur mit Raum als nicht aufgezeichnet", () => {
    expect(ok(session("a", { recorded: true }), { recorded: "yes" })).toBe(true);
    expect(ok(session("a", { recorded: true }), { recorded: "no" })).toBe(false);
    expect(ok(session("a"), { recorded: "yes" })).toBe(false);
    expect(ok(session("a"), { recorded: "no" })).toBe(true);
    expect(ok(session("a", { room: "" }), { recorded: "no" })).toBe(false);
  });
  it("Favoriten, ohne Raum, Lightning Talks am Titel", () => {
    expect(ok(session("a"), { favorites: true }, ["a"])).toBe(true);
    expect(ok(session("a"), { favorites: true })).toBe(false);
    expect(ok(session("a", { room: "" }), { room: NO_ROOM })).toBe(true);
    expect(ok(session("a", { title: "Lightning Talks – Tag 2" }), presetFilter("lightning"))).toBe(true);
  });
  it("Einstiege setzen Filter, jeder Aufruf eine eigene Kopie", () => {
    presetFilter("sos").kinds.push("x");
    expect(presetFilter("sos").kinds).toEqual(["sos"]);
    expect(sameFilter(presetFilter(""), emptyFilter())).toBe(true);
    expect(filterCount({ ...presetFilter("my"), tracks: ["a", "b"], recorded: "no" })).toBe(4);
  });
});

describe("buildCalendar", () => {
  it("Räume in der Reihenfolge des Fahrplans, Raster ab der vollen Stunde", () => {
    const c = buildCalendar([session("a", { room: "fork" }, "11:15", "11:55"), session("b", { room: "access" }, "12:30", "13:10"), session("c", { room: "" })], ["access", "fork"])!;
    expect(c.startMs).toBe(at("11:00"));
    expect(c.minutes).toBe(180);
    expect(c.rooms.map((r) => r.name)).toEqual(["access", "fork"]);
    expect(c.rooms[1].items[0]).toMatchObject({ top: 15, height: 40, lane: 0, lanes: 1 });
  });
  it("Überschneidungen stehen nebeneinander, spätere Einträge wieder in voller Breite", () => {
    const c = buildCalendar([session("a", {}, "11:00", "12:00"), session("b", {}, "11:30", "12:30"), session("c", {}, "12:30", "13:00")], [])!;
    expect(c.rooms[0].items.map((i) => [i.s.guid, i.lane, i.lanes])).toEqual([["a", 0, 2], ["b", 1, 2], ["c", 0, 1]]);
  });
  it("ohne Einträge mit Raum gibt es keinen Kalender", () => {
    expect(buildCalendar([session("a", { room: "" })], [])).toBeNull();
  });
});
