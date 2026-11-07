import { describe, expect, it } from "vitest";
import type { HubEvent } from "$lib/api/types";
import { fallbackDays, mergeSchedule, type MergeContext } from "./merge";
import type { Schedule } from "./types";

const ctx: MergeContext = {
  rooms: [{ id: "r1", name: "Saal 1", slug: "saal-1", is_official: true, room_type: "lecturehall", capacity: 3000, recording_state: "record_by_default" }],
  tracks: [{ id: 7, name: "Hardware" }],
  hubUi: "https://events.ccc.de/congress/2026/hub/de",
  pick: (t) => t?.de || t?.en || "",
  fallback: { title: "40C3", acronym: "40c3", start: "2026-12-27", end: "2026-12-30", timeZone: "Europe/Berlin" },
};

const ev = (id: string, over: Partial<HubEvent> = {}): HubEvent => ({
  id,
  slug: "slug-" + id,
  kind: "sos",
  name: "SoS " + id,
  schedule_start: "2026-12-28T14:00:00+01:00",
  schedule_end: "2026-12-28T15:30:00+01:00",
  ...over,
});

describe("mergeSchedule", () => {
  it("baut einen Fahrplan nur aus Hub-Events, wenn schedule.json fehlt", () => {
    const s = mergeSchedule(null, [ev("a", { location: "Bei der Rakete" }), ev("b", { room_id: "r1", track_id: 7, kind: "assembly" })], ctx)!;
    expect(s.days).toHaveLength(4);
    const a = s.sessions.find((x) => x.guid === "a")!;
    expect(a).toMatchObject({ day: 1, durationMin: 90, room: "", location: "Bei der Rakete", kind: "sos", source: "hub" });
    expect(a.url).toBe("https://events.ccc.de/congress/2026/hub/de/event/slug-a/");
    expect(s.sessions.find((x) => x.guid === "b")).toMatchObject({ room: "Saal 1", track: "Hardware" });
  });

  it("schedule.json hat Vorrang und wird nur ergänzt; Events ohne Startzeit fallen weg", () => {
    const json: Schedule = {
      title: "",
      acronym: "",
      version: "1",
      timeZone: "Europe/Berlin",
      days: fallbackDays("2026-12-27", "2026-12-30"),
      rooms: ["Saal 1"],
      tracks: [],
      sessions: [
        { guid: "x", title: "Talk", subtitle: "", start: "2026-12-27T11:00:00+01:00", startMs: Date.parse("2026-12-27T11:00:00+01:00"), endMs: 0, durationMin: 40, day: 0, room: "Saal 1", track: "", type: "", language: "", abstract: "", description: "", persons: [], url: "", links: [], source: "schedule" },
      ],
    };
    const s = mergeSchedule(json, [ev("x", { kind: "official", name: "anderer Name" }), ev("y"), ev("z", { schedule_start: null })], ctx)!;
    expect(s.sessions.map((x) => x.guid)).toEqual(["x", "y"]);
    expect(s.sessions[0]).toMatchObject({ title: "Talk", kind: "official", source: "schedule" });
  });
});
