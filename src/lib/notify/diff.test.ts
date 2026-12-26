import { describe, expect, it } from "vitest";
import type { Schedule, Session } from "$lib/schedule/types";
import { diffFavorites, diffHubFavorites, favoriteFingerprints, favoriteHubFingerprints, fingerprint, notificationId } from "./diff";

const s = (guid: string, over: Partial<Session> = {}): Session => ({
  guid,
  title: "Talk " + guid,
  subtitle: "",
  start: "2026-12-27T11:00:00+01:00",
  startMs: 0,
  endMs: 0,
  durationMin: 40,
  day: 0,
  room: "Saal 1",
  track: "",
  type: "",
  language: "",
  abstract: "",
  description: "",
  persons: [],
  url: "",
  links: [],
  ...over,
});
const sched = (sessions: Session[]): Schedule => ({ title: "", acronym: "", version: "1", timeZone: "Europe/Berlin", days: [], rooms: [], tracks: [], sessions });

describe("diffFavorites", () => {
  const before = favoriteFingerprints(sched([s("a"), s("b"), s("c"), s("x")]), ["a", "b", "c"]);

  it("nimmt nur Favoriten in die Basis", () => {
    expect(Object.keys(before).sort()).toEqual(["a", "b", "c"]);
  });

  it("erkennt verschobene, umgezogene, umbenannte und entfallene Einträge", () => {
    const after = sched([
      s("a", { start: "2026-12-27T12:00:00+01:00" }),
      s("b", { room: "Saal G", title: "Neuer Titel" }),
      s("x", { room: "egal, kein Favorit" }),
    ]);
    const ch = diffFavorites(before, after);
    expect(ch.find((c) => c.guid === "a")?.kinds).toEqual(["time"]);
    expect(ch.find((c) => c.guid === "b")?.kinds).toEqual(["room", "title"]);
    expect(ch.find((c) => c.guid === "c")).toMatchObject({ kinds: ["removed"], title: "Talk c" });
    expect(ch).toHaveLength(3);
  });

  it("entfallen, auch wenn die Hub-Events den Eintrag noch kennen", () => {
    const ch = diffFavorites(before, sched([s("a"), s("b"), s("c", { source: "hub", room: "" })]));
    expect(ch).toMatchObject([{ guid: "c", kinds: ["removed"] }]);
  });

  it("meldet nichts ohne Änderung", () => {
    expect(diffFavorites(before, sched([s("a"), s("b"), s("c")]))).toEqual([]);
  });

  it("Fingerabdruck und IDs sind stabil", () => {
    expect(fingerprint(s("a"))).toBe("2026-12-27T11:00:00+01:00|40|Saal 1|Talk a");
    expect(notificationId("abc")).toBe(notificationId("abc"));
    expect(notificationId("abc")).toBeGreaterThan(0);
    expect(notificationId("abc")).toBeLessThan(2 ** 31);
  });
});

describe("diffHubFavorites (Self-organized Sessions u. a.)", () => {
  const hub = (guid: string, over: Partial<Session> = {}) =>
    s(guid, { source: "hub", start: "2026-12-28T14:00:00+01:00", end: "2026-12-28T15:00:00+01:00", location: "Rakete", ...over });
  const before = favoriteHubFingerprints(sched([hub("h1"), hub("h2"), hub("h3"), s("json")]), ["h1", "h2", "h3", "json"]);

  it("nimmt nur Hub-Einträge und rechnet wie der Android-Worker", () => {
    expect(Object.keys(before).sort()).toEqual(["h1", "h2", "h3"]);
    expect(before.h1).toBe("2026-12-28T14:00:00+01:00|2026-12-28T15:00:00+01:00|Rakete|Talk h1");
  });

  it("erkennt neue Zeit, neuen Ort und Wegfall", () => {
    const ch = diffHubFavorites(before, sched([hub("h1", { end: "2026-12-28T15:30:00+01:00" }), hub("h2", { roomId: "r7" })]));
    expect(ch.find((c) => c.guid === "h1")?.kinds).toEqual(["time"]);
    expect(ch.find((c) => c.guid === "h2")?.kinds).toEqual(["room"]);
    expect(ch.find((c) => c.guid === "h3")?.kinds).toEqual(["removed"]);
  });
});
