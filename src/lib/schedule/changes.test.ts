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
  it("ein leerer Stand gilt nicht als „alles entfällt“", () => {
    expect(diff([s("a")], [])).toEqual([]);
    expect(diff([], [s("a")])).toEqual([]);
  });
});

describe("mergeChanges", () => {
  const change = (kind: Change["kind"], over: Partial<Change>): Change => ({ guid: "a", kind, at: NOW, favorite: false, ...over });
  const log = (c: Change): Changes => ({ [c.guid]: c });
  const A = snapshot(s("a"));
  const B = snapshot(s("a", { room: "access" }));
  const C = snapshot(s("a", { room: "inspect" }));

  it("sammelt nicht angesehene Änderungen gegenüber dem zuletzt bekannten Stand", () => {
    const m = mergeChanges(log(change("changed", { old: A, now: B })), [change("changed", { old: B, now: C, at: NOW + 1 })], 0, NOW);
    expect(m.a).toMatchObject({ kind: "changed", old: A, now: C, at: NOW + 1 });
  });
  it("hebt sich auf: zurückverschoben oder neu und wieder entfallen", () => {
    expect(mergeChanges(log(change("changed", { old: A, now: B })), [change("changed", { old: B, now: A })], 0, NOW)).toEqual({});
    expect(mergeChanges(log(change("new", { now: A })), [change("removed", { old: A })], 0, NOW)).toEqual({});
  });
  it("neu und dann geändert bleibt neu, entfallen und wieder da wird geändert oder verschwindet", () => {
    expect(mergeChanges(log(change("new", { now: A })), [change("changed", { old: A, now: B })], 0, NOW).a).toMatchObject({ kind: "new", now: B });
    expect(mergeChanges(log(change("removed", { old: A })), [change("new", { now: B })], 0, NOW).a).toMatchObject({ kind: "changed", old: A, now: B });
    expect(mergeChanges(log(change("removed", { old: A })), [change("new", { now: A })], 0, NOW)).toEqual({});
  });
  it("nach dem Ansehen beginnt der Vergleich neu; ein Favorit bleibt markiert", () => {
    const m = mergeChanges(log(change("changed", { old: A, now: B, favorite: true })), [change("changed", { old: B, now: C, at: NOW + 5 })], NOW, NOW);
    expect(m.a).toMatchObject({ old: B, now: C, favorite: true });
  });
  it("dieselbe Änderung noch einmal erkannt gilt nicht als neu", () => {
    const m = mergeChanges(log(change("changed", { old: A, now: B })), [change("changed", { old: A, now: B, at: NOW + 9 })], 0, NOW);
    expect(m.a.at).toBe(NOW);
  });
  it("vergisst Vergangenes", () => {
    expect(mergeChanges(log(change("changed", { old: A, now: B })), [], 0, at("15:00"))).toEqual({});
  });
});
