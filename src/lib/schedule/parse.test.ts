import { describe, expect, it } from "vitest";
import { durationToMinutes, parseSchedule } from "./parse";

const ev = (guid: string, date: string, room: string, extra: object = {}) => ({
  guid,
  id: 1,
  date,
  start: date.slice(11, 16),
  duration: "00:40",
  room,
  title: "Talk " + guid,
  persons: [{ public_name: "Ada" }, { name: "Grace" }],
  links: [{ url: "https://example.org", title: "Ex" }, { url: "javascript:alert(1)", title: "böse" }],
  ...extra,
});

const sample = {
  schedule: {
    version: "1.0",
    conference: {
      acronym: "40c3",
      title: "40. Chaos Communication Congress",
      time_zone_name: "Europe/Berlin",
      rooms: [{ name: "Saal 1" }, { name: "Saal 2" }],
      tracks: [{ name: "Hardware", color: "#ff0000" }],
      days: [
        {
          index: 0,
          date: "2026-12-27",
          day_start: "2026-12-27T10:00:00+01:00",
          day_end: "2026-12-28T04:00:00+01:00",
          rooms: {
            "Saal 2": [ev("b", "2026-12-27T11:00:00+01:00", "Saal 2")],
            "Saal 1": [ev("a", "2026-12-27T11:00:00+01:00", "Saal 1"), ev("c", "2026-12-27T10:30:00+01:00", "Saal 1")],
          },
        },
        {
          index: 1,
          date: "2026-12-28",
          day_start: "2026-12-28T10:00:00+01:00",
          day_end: "2026-12-29T04:00:00+01:00",
          rooms: { "Saal 1": [ev("a", "2026-12-27T11:00:00+01:00", "Saal 1"), { guid: "kaputt" }] },
        },
      ],
    },
  },
};

describe("parseSchedule: Räume", () => {
  it("nennt jeden Raumnamen nur einmal, auch wenn conference.rooms ihn doppelt enthält", () => {
    const ev = (guid: string) => ({ guid, title: guid, date: "2026-12-27T11:00:00+01:00", duration: "00:40" });
    const s = parseSchedule({
      schedule: {
        conference: {
          rooms: [{ name: "fork" }, { name: "Workshop" }, { name: "access" }, { name: "Workshop" }],
          days: [{ index: 1, date: "2026-12-27", rooms: { access: [ev("a")], Workshop: [ev("b")], fork: [ev("c")], Extra: [ev("d")] } }],
        },
      },
    });
    expect(s.rooms).toEqual(["fork", "Workshop", "access", "Extra"]);
  });
});

describe("parseSchedule", () => {
  it("liest Tage, Räume und sortiert nach Zeit und Raum", () => {
    const s = parseSchedule(sample);
    expect(s.acronym).toBe("40c3");
    expect(s.days.map((d) => d.date)).toEqual(["2026-12-27", "2026-12-28"]);
    expect(s.rooms).toEqual(["Saal 1", "Saal 2"]);
    expect(s.sessions.map((x) => x.guid)).toEqual(["c", "a", "b"]); // doppelte/kaputte raus
  });

  it("berechnet Ende, Personen und filtert unsichere Links", () => {
    const a = parseSchedule(sample).sessions.find((x) => x.guid === "a")!;
    expect(a.durationMin).toBe(40);
    expect(a.endMs - a.startMs).toBe(40 * 60_000);
    expect(a.persons.map((p) => p.name)).toEqual(["Ada", "Grace"]);
    expect(a.links).toEqual([{ url: "https://example.org", title: "Ex" }]);
  });

  it("wirft bei Unsinn", () => {
    expect(() => parseSchedule({})).toThrow();
  });

  it("durationToMinutes", () => {
    expect(durationToMinutes("01:30")).toBe(90);
    expect(durationToMinutes("0:05:00")).toBe(5);
    expect(durationToMinutes("x")).toBe(0);
  });
});
