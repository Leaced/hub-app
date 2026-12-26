import { describe, expect, it } from "vitest";
import type { HubEvent } from "$lib/api/types";
import { fallbackDays, mergeSchedule, text, type MergeContext } from "./merge";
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

describe("text", () => {
  it("macht aus allem einen String", () => {
    expect(text(null)).toBe("");
    expect(text("de")).toBe("de");
    expect(text(["de", "en"])).toBe("de, en");
    expect(text({ de: "Hallo", en: "Hello" }, (t) => t?.de ?? "")).toBe("Hallo");
    expect(text([{ tag: "de" }, { name: "English" }])).toBe("de, English");
    expect(text({ foo: 1 })).toBe("");
  });
});

describe("mergeSchedule mit älteren API-Formaten", () => {
  it("stürzt bei Listen/Übersetzungsobjekten nicht ab", () => {
    const odd = {
      id: "e1",
      slug: "x",
      kind: "sos",
      name: { de: "Sitzung", en: "Session" },
      language: ["de", "en"],
      abstract: { de: "Kurz", en: "Short" },
      schedule_start: "2025-12-27T12:00:00+01:00",
      schedule_end: null,
      speakers: [null, { display_name: "A" }],
    } as unknown as HubEvent;
    const ctx: MergeContext = {
      rooms: [],
      tracks: [],
      hubUi: "https://h/de",
      pick: (t) => t?.de ?? "",
      fallback: { title: "39C3", acronym: "39c3", start: "2025-12-27", end: "2025-12-30", timeZone: "Europe/Berlin" },
    };
    const s = mergeSchedule(null, [odd, null as unknown as HubEvent], ctx)!;
    expect(s.sessions).toHaveLength(1);
    expect(s.sessions[0]).toMatchObject({ title: "Sitzung", language: "de, en", abstract: "Kurz", persons: [expect.objectContaining({ name: "A" })] });
  });
});

describe("Sprachen und Übersetzungen", () => {
  const lang = (tag: string) => ({ tag });
  it("nimmt languages und nur ersatzweise das alte Feld language", () => {
    const of = (over: Partial<HubEvent>) => mergeSchedule(null, [ev("a", over)], ctx)!.sessions[0].language;
    expect(of({ languages: [lang("en"), lang("gsg")], language: "de" })).toBe("en, gsg");
    expect(of({ languages: [], language: "de, en" })).toBe("de, en");
    expect(of({ language: "de" })).toBe("de");
  });
  it("übernimmt Live-Übersetzungen, auch bei unerwarteten Angaben", () => {
    const odd = [{ language: "EN", type: "audio" }, { language: "gsg", type: "neu" }, { language: null }, null] as unknown as HubEvent["interpretations"];
    expect(mergeSchedule(null, [ev("a", { interpretations: odd })], ctx)!.sessions[0].interpretations).toEqual([
      { language: "en", type: "audio" },
      { language: "gsg", type: "audio" },
    ]);
    expect(mergeSchedule(null, [ev("a")], ctx)!.sessions[0].interpretations).toEqual([]);
  });
});
