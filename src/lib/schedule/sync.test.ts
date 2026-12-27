import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HubEvent } from "$lib/api/types";
import { diffSessions } from "./changes";

const db = new Map<string, unknown>();
const net = vi.hoisted(() => ({ events: [] as unknown[], json: "" }));
vi.mock("$lib/api/hub", () => ({ listHubEvents: async () => net.events, listFavoriteEventIds: async () => [], setHubFavorite: async () => {}, listLanguages: async () => [] }));
vi.mock("$lib/core/net", async (original) => ({
  ...(await original<object>()),
  httpRead: async (_url: string, _init: unknown, read: (res: Response, alive: () => void) => unknown) => read(new Response(net.json, { status: 200 }), () => {}),
  readText: (res: Response) => res.text(),
}));
vi.mock("$lib/storage/idb", () => ({
  idbGet: async (_: string, k: string) => structuredClone(db.get(k)),
  idbSet: async (_: string, k: string, v: unknown) => void db.set(k, JSON.parse(JSON.stringify(v))),
  idbDelete: async (_: string, k: string) => void db.delete(k),
}));
vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-27T10:00:00Z"));

const START = "2026-12-28T17:30:00+01:00";
const talk = (id: string, title: string, room = "SoS Prag") => ({ guid: id, title, date: START, duration: "00:55", room, persons: [], links: [] });
const schedule = (...talks: ReturnType<typeof talk>[]) =>
  JSON.stringify({
    schedule: {
      version: String(talks.length),
      conference: { title: "40C3", acronym: "40c3", time_zone_name: "Europe/Berlin", days: [{ index: 1, date: "2026-12-28", day_start: "2026-12-28T06:00:00+01:00", day_end: "2026-12-29T06:00:00+01:00", rooms: { "SoS Prag": talks } }] },
    },
  });
const event = (id: string, name: string) => ({ id, slug: id, name, kind: "self-organized", schedule_start: START, schedule_end: "2026-12-28T18:25:00+01:00", room_id: "r1" }) as unknown as HubEvent;

async function start() {
  vi.resetModules();
  const sync = await import("./sync.svelte");
  const found: ReturnType<typeof diffSessions> = [];
  const listen = (d: Parameters<Parameters<typeof sync.onHubEventsUpdated>[0]>[2]) => d && void found.push(...diffSessions(d.before, d.after, new Set(), Date.now(), d.unscheduled));
  sync.onScheduleUpdated((_id, _s, _m, d) => listen(d));
  sync.onHubEventsUpdated((_id, _s, d) => listen(d));
  return { sync, found, load: () => sync.loadSchedule("40c3", true) };
}

beforeEach(() => {
  db.clear();
  net.events = [event("a", "Bekannt")];
  net.json = schedule(talk("a", "Bekannt"));
});

describe("Änderungen über beide Quellen", () => {
  it("steht ein Eintrag aus der API später auch in schedule.json, ist er nur einmal neu", async () => {
    const { found, load } = await start();
    await load();
    expect(found).toEqual([]);
    net.events = [event("a", "Bekannt"), event("b", "Self-organized")];
    await load();
    expect(found.map((c) => [c.guid, c.kind])).toEqual([["b", "new"]]);
    net.json = schedule(talk("a", "Bekannt"), talk("b", "Self-organized"));
    await load();
    expect(found).toHaveLength(1);
  });
  it("auch nach einem Neustart zählt der ganze gespeicherte Fahrplan", async () => {
    net.events = [event("a", "Bekannt"), event("b", "Self-organized")];
    await (await start()).load();
    const { found, load } = await start();
    net.json = schedule(talk("a", "Bekannt"), talk("b", "Self-organized"));
    await load();
    expect(found).toEqual([]);
  });
  it("Entfallenes wird einmal gemeldet, wenn es aus beiden Quellen weg ist", async () => {
    net.events = [event("a", "Bekannt"), event("b", "Weg")];
    net.json = schedule(talk("a", "Bekannt"), talk("b", "Weg"));
    const { found, load } = await start();
    await load();
    net.json = schedule(talk("a", "Bekannt"));
    await load();
    expect(found).toEqual([]);
    net.events = [event("a", "Bekannt")];
    await load();
    expect(found.map((c) => [c.guid, c.kind])).toEqual([["b", "removed"]]);
  });
});
