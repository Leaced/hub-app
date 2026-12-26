import { describe, expect, it } from "vitest";
import { parseLive, streamLink } from "./media";

const ACCESS = "1f2ddfbc-7e8c-5af7-b018-ccdac5b7f5c2";
const room = (slug: string, over: object = {}) => ({ guid: "", slug, schedulename: slug, display: slug, link: `https://streaming.media.ccc.de/40c3/${slug}`, ...over });
// Aufbau wie view/streams-json-v2.php in voc/streaming-website
const v2 = [
  "kaputt",
  {
    slug: "40c3",
    isCurrentlyStreaming: true,
    groups: [
      { group: "Main Halls", rooms: [room("access", { guid: ACCESS.toUpperCase() }), room("fork", { guid: "f" })] },
      { group: "Other", rooms: [room("mauldasch", { guid: null, schedulename: "Chaos  Mauldasch" }), room("boese", { link: "https://evil.example/x" }), null] },
    ],
  },
];
const url = (s: string) => `https://streaming.media.ccc.de/40c3/${s}`;

describe("Livestream zum Raum", () => {
  const conf = parseLive(v2, "40C3")!;
  it("liest nur Räume mit Adresse auf media.ccc.de", () => {
    expect(conf.streaming).toBe(true);
    expect(conf.rooms.map((r) => r.link)).toEqual(["access", "fork", "mauldasch"].map(url));
  });
  it("ordnet über die Raum-ID zu, auch wenn der Raum anders heißt", () => {
    expect(streamLink(conf.rooms, { id: ACCESS, name: "Saal 1" })).toBe(url("access"));
  });
  it("über den Namen nur, wenn eine Seite keine ID kennt und der Name eindeutig ist", () => {
    expect(streamLink(conf.rooms, { name: "Fork" })).toBe(url("fork"));
    expect(streamLink(conf.rooms, { id: "x", name: "chaos mauldasch" })).toBe(url("mauldasch"));
    // gleicher Name, aber nachweislich ein anderer Raum
    expect(streamLink(conf.rooms, { id: "x", name: "fork" })).toBe("");
    expect(streamLink(conf.rooms, { name: "fork", ambiguous: true })).toBe("");
    expect(streamLink([...conf.rooms, ...conf.rooms], { name: "fork" })).toBe("");
    expect(streamLink(conf.rooms, { name: "" })).toBe("");
  });
  it("übersteht Unsinn", () => {
    for (const x of [null, {}, [1], [{ slug: "40c3", groups: 5 }]]) expect(parseLive(x, "40c3")?.rooms ?? []).toEqual([]);
  });
});
