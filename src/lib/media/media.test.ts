import { describe, expect, it } from "vitest";
import { parseStreams, playableRecordings, roomForSchedule, type MediaEvent } from "./media";

const v2 = [
  {
    conference: "39C3",
    slug: "39c3",
    isCurrentlyStreaming: true,
    groups: [
      {
        group: "Live",
        rooms: [
          {
            slug: "saal1",
            schedulename: "Saal 1",
            display: "Saal 1",
            thumb: "https://streaming.media.ccc.de/thumbs/s1.png",
            talks: { current: { title: "Eröffnung" }, next: { title: "Danach" } },
            streams: [
              { slug: "hd-native", display: "Saal 1 HD", type: "video", isTranslated: false, urls: { hls: { url: "https://cdn.c3voc.de/hls/s1/native_hd.m3u8" } } },
              { slug: "hd-translated", display: "Translated", type: "video", isTranslated: true, urls: { webm: { url: "https://cdn.c3voc.de/s1_translated_hd.webm" } } },
              { slug: "audio", display: "Audio", type: "audio", urls: { mp3: { url: "https://cdn.c3voc.de/s1_native.mp3" }, opus: { url: "https://cdn.c3voc.de/s1_native.opus" } } },
              { slug: "dash", type: "dash", urls: { dash: { url: "https://cdn.c3voc.de/dash/s1/manifest.mpd" } } },
            ],
          },
          { slug: "leer", display: "Ohne Streams", streams: [] },
        ],
      },
    ],
  },
  "kaputt",
];

describe("parseStreams", () => {
  it("liest Räume und bevorzugte Varianten", () => {
    const [c] = parseStreams(v2);
    expect(c).toMatchObject({ slug: "39c3", live: true });
    expect(c.rooms).toHaveLength(1);
    const r = c.rooms[0];
    expect(r).toMatchObject({ slug: "saal1", current: "Eröffnung", next: "Danach" });
    expect(r.variants.map((v) => [v.kind, v.format, v.translated])).toEqual([
      ["video", "hls", false],
      ["video", "file", true],
      ["audio", "file", false],
    ]);
    expect(r.variants[2].url).toMatch(/\.opus$/);
    expect(roomForSchedule(c, "saal 1")?.slug).toBe("saal1");
  });
  it("übersteht Unsinn", () => {
    expect(parseStreams(null)).toEqual([]);
    expect(parseStreams({})).toEqual([]);
  });
});

describe("playableRecordings", () => {
  it("MP4 in Originalsprache und HD zuerst", () => {
    const ev = {
      recordings: [
        { url: "https://x/a.webm", mime: "video/webm", language: "deu-eng", hd: true, width: 1920 },
        { url: "https://x/b.mp4", mime: "video/mp4", language: "eng", hd: true, width: 1920 },
        { url: "https://x/c.mp4", mime: "video/mp4", language: "deu-eng", hd: false, width: 720 },
        { url: "https://x/d.mp4", mime: "video/mp4", language: "deu-eng", hd: true, width: 1920 },
        { url: "https://x/e.srt", mime: "application/x-subrip", language: "deu", hd: false, width: 0 },
        { url: "https://x/f.mp3", mime: "audio/mpeg", language: "deu", hd: false, width: 0 },
      ],
    } as MediaEvent;
    expect(playableRecordings(ev, "de").map((r) => r.url.split("/").pop())).toEqual(["d.mp4", "c.mp4", "b.mp4", "a.webm", "f.mp3"]);
  });
});
