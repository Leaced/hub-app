import { describe, expect, it } from "vitest";
import { changedFields, countKinds, diffSessions, mergeChanges, snapshot, type Change, type Changes } from "./changes";
import type { Session } from "./types";

const at = (hm: string) => Date.parse(`2026-12-27T${hm}:00+01:00`);
const NOW = at("12:00");
const s = (guid: string, over: Partial<Session> = {}): Session => ({
  guid, title: "Talk " + guid, subtitle: "", start: "", startMs: at("14:00"), endMs: at("14:40"), durationMin: 40, day: 1, room: "fork", track: "", type: "",
  language: "de", abstract: "", description: "", persons: [], url: "", links: [], ...over,
});
const diff = (a: Session[], b: Session[], favs: string[] = [], now = NOW) => diffSessions(a, b, new Set(favs), now);
const by = (list: Change[]) => Object.fromEntries(list.map((c) => [c.guid, c]));

describe("diffSessions", () => {
  it("erkennt neu, geändert und entfallen – mit altem und neuem Stand", () => {
    const d = by(diff([s("a"), s("b"), s("c")], [s("a"), s("b", { room: "access", title: "Anders" }), s("d")], ["b"]));
    expect(Object.keys(d).sort()).toEqual(["b", "c", "d"]);
    expect(d.b).toMatchObject({ kind: "changed", favorite: true, old: { room: "fork" }, now: { room: "access" } });
    expect(changedFields(d.b.old!, d.b.now!)).toEqual(["place", "title"]);
    expect(d.c).toMatchObject({ kind: "removed", favorite: false, old: { title: "Talk c" } });
    expect(d.d).toMatchObject({ kind: "new", now: { title: "Talk d" } });
    expect(countKinds(Object.values(d))).toEqual({ new: 1, changed: 1, removed: 1 });
  });
  it("ignoriert Vergangenes, aber nicht, was in die Zukunft rückt", () => {
    const past = { startMs: at("10:00"), endMs: at("10:40") };
    expect(diff([s("a", past)], [s("a", { ...past, room: "x" }), s("b", past)])).toEqual([]);
    expect(diff([s("a", past)], [s("a")])[0].kind).toBe("changed");
  });
  it("aus der API bekannt und später auch in schedule.json: weder neu noch verlegt", () => {
    const hub = s("a", { source: "hub", room: "", roomId: "r1", title: "Titel" });
    expect(diff([s("x"), hub], [s("x"), s("a", { source: "schedule", room: "SoS Prag", roomId: "r1", title: "Titel (gekürzt)" })])).toEqual([]);
    expect(diff([s("x"), hub], [s("x"), s("a", { room: "SoS Prag" })])).toEqual([]);
    const moved = diff([s("x"), { ...hub, room: "SoS Prag" }], [s("x"), s("a", { room: "SoS Shanghai", startMs: at("15:00"), endMs: at("16:00") })]);
    expect(moved[0]).toMatchObject({ kind: "changed" });
    expect(changedFields(moved[0].old!, moved[0].now!)).toEqual(["time", "place"]);
  });
  it("im Hub verlegt zählt weiter, auch ohne Raumnamen", () => {
    const hub = (roomId: string) => s("a", { source: "hub", room: "", roomId });
    expect(diff([hub("r1")], [hub("r2")])[0].kind).toBe("changed");
    expect(diff([hub("r1")], [{ ...hub("r1"), room: "SoS Prag" }])).toEqual([]);
  });
  it("ein Favorit ist nie neu – außer er bekommt erst jetzt eine Zeit", () => {
    expect(diff([s("x")], [s("x"), s("a")], ["a"])).toEqual([]);
    expect(diffSessions([s("x")], [s("x"), s("a")], new Set(["a"]), NOW, new Set(["a"]))[0]).toMatchObject({ kind: "new", favorite: true });
  });
  it("ein leerer Stand gilt nicht als „alles entfällt“", () => {
    expect(diff([s("a")], [])).toEqual([]);
    expect(diff([], [s("a")])).toEqual([]);
  });
});

describe("mergeChanges", () => {
  const change = (kind: Change["kind"], over: Partial<Change>): Change => ({ guid: "a", kind, favorite: false, ...over });
  const log = (c: Change): Changes => ({ [c.guid]: c });
  const A = snapshot(s("a"));
  const B = snapshot(s("a", { room: "access" }));
  const C = snapshot(s("a", { room: "inspect" }));

  it("sammelt nicht angesehene Änderungen gegenüber dem zuletzt bekannten Stand", () => {
    const m = mergeChanges(log(change("changed", { old: A, now: B })), [change("changed", { old: B, now: C})], NOW);
    expect(m.a).toMatchObject({ kind: "changed", old: A, now: C});
  });
  it("hebt sich auf: zurückverschoben oder neu und wieder entfallen", () => {
    expect(mergeChanges(log(change("changed", { old: A, now: B })), [change("changed", { old: B, now: A })], NOW)).toEqual({});
    expect(mergeChanges(log(change("new", { now: A })), [change("removed", { old: A })], NOW)).toEqual({});
  });
  it("neu und dann geändert bleibt neu, entfallen und wieder da wird geändert oder verschwindet", () => {
    expect(mergeChanges(log(change("new", { now: A })), [change("changed", { old: A, now: B })], NOW).a).toMatchObject({ kind: "new", now: B });
    expect(mergeChanges(log(change("removed", { old: A })), [change("new", { now: B })], NOW).a).toMatchObject({ kind: "changed", old: A, now: B });
    expect(mergeChanges(log(change("removed", { old: A })), [change("new", { now: A })], NOW)).toEqual({});
  });
  it("ein Favorit bleibt markiert, dieselbe Änderung noch einmal erkannt ändert nichts", () => {
    const known = log(change("changed", { old: A, now: B, favorite: true }));
    expect(mergeChanges(known, [change("changed", { old: A, now: B })], NOW)).toEqual(known);
  });
  it("vergisst Vergangenes", () => {
    expect(mergeChanges(log(change("changed", { old: A, now: B })), [], at("15:00"))).toEqual({});
  });
});
