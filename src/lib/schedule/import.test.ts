import { describe, expect, it } from "vitest";
import { matchFavorites, parseFavorites } from "./import";
import type { Session } from "./types";

const A = "7202df07-050c-552f-8318-992f94e40ef0";
const B = "8202df07-050c-552f-8318-992f94e40ef1";
const at = (d: string) => Date.parse(`2026-12-${d}:00+01:00`);
const s = (guid: string, title: string, over: Partial<Session> = {}): Session => ({
  guid, title, subtitle: "", start: "", startMs: at("27T11:00"), endMs: at("27T12:00"), durationMin: 60, day: 1, room: "fork", track: "", type: "",
  language: "de", abstract: "", description: "", persons: [], url: "", links: [], ...over,
});
const sessions = [
  s(A, "Eröffnung", { url: "https://events.ccc.de/congress/2026/hub/event/40c3-2576-40c3-opening-ceremony/" }),
  s(B, "Größe  zählt", { startMs: at("28T11:00") }),
  s("c", "Plenum", { startMs: at("27T10:00") }),
  s("d", "Plenum", { startMs: at("28T10:00") }),
];
const ids = (l: { session: Session }[]) => l.map((m) => m.session.guid);

// Aufbau wie JsonSessionFormatTest.kt in EventFahrplan
const lecture = (over: object) => ({ lecture_id: "", title: "", subtitle: "", day: 0, room: "", slug: "", url: "", speakers: "", abstract: "", starts_at: "1970-01-01T00:00:00Z", recorded: true, ...over });
const json = (...l: object[]) => JSON.stringify({ lectures: l.map(lecture) });

describe("Favoriten aus EventFahrplan: JSON", () => {
  it("ordnet über die Kennung zu und trennt neu, vorhanden, unbekannt", () => {
    const e = parseFavorites(json({ lecture_id: A.toUpperCase(), title: "umbenannt" }, { lecture_id: B, title: "x" }, { lecture_id: "999", title: "Schicht" }));
    const p = matchFavorites(e, sessions, new Set([B]));
    expect([ids(p.fresh), ids(p.known), p.missing.map((m) => m.title)]).toEqual([[A], [B], ["Schicht"]]);
    expect(p.fresh[0].byTitle).toBe(false);
  });
  it("sonst über Titel, bei gleichen Titeln nur mit passender Startzeit", () => {
    const e = parseFavorites(json({ lecture_id: "1", title: "größe zählt" }, { lecture_id: "2", title: "Plenum", starts_at: "2026-12-28T09:00:00Z" }, { lecture_id: "3", title: "Plenum", starts_at: "2026-12-29T09:00:00Z" }));
    const p = matchFavorites(e, sessions, new Set());
    expect(ids(p.fresh)).toEqual(["d", B]);
    expect(p.fresh.every((m) => m.byTitle)).toBe(true);
    expect(p.missing).toHaveLength(1);
  });
  it("nennt denselben Eintrag nur einmal", () => {
    expect(matchFavorites(parseFavorites(json({ lecture_id: A }, { lecture_id: "x", title: "Eröffnung" })), sessions, new Set()).fresh).toHaveLength(1);
  });
});

describe("Favoriten aus EventFahrplan: Text", () => {
  it("liest Titel und Link je Block", () => {
    const text =
      "Eröffnung (neu)\nSonntag, 27. Dezember 2026, 11:00 MEZ (Europe/Berlin), fork\n\nhttps://events.ccc.de/congress/2026/hub/event/40c3-2576-40c3-opening-ceremony" +
      `\n\n---\n\nAnderer Titel\nMontag\n\nhttps://example.org/event/${B}/\n\n---\n\nGröße zählt\nMontag\n\nhttps://example.org/unbekannt`;
    const p = matchFavorites(parseFavorites(text), sessions, new Set());
    expect(ids(p.fresh)).toEqual([A, B]);
  });
  it("unterscheidet Termine mit gleichem Titel über den Link, unabhängig von der Sprache in der Adresse", () => {
    const hub = "https://events.ccc.de/congress/2026/hub";
    const twice = ["workshop", "workshop-c9"].map((slug, i) => s(slug, "Workshop", { startMs: at(`2${7 + i}T14:00`), url: `${hub}/de/event/${slug}/` }));
    const text = `Workshop\r\nMontag, 28. Dezember 2026 14:00 MEZ (Europe/Berlin), Saal\r\n\r\n${hub}/event/workshop-c9/`;
    const p = matchFavorites(parseFavorites(text), twice, new Set());
    expect(ids(p.fresh)).toEqual(["workshop-c9"]);
    expect(p.fresh[0].byTitle).toBe(false);
  });
});

describe("parseFavorites: fremde Inhalte", () => {
  it("liefert nichts statt abzustürzen", () => {
    for (const x of ["", "Hallo Welt", "{kaputt", "{}", '{"lectures":5}', "[null, 3, {}]", "null"]) expect(parseFavorites(x)).toEqual([]);
  });
  it("liest auch mit BOM und eine reine Liste von Kennungen", () => {
    expect(parseFavorites("\uFEFF" + json({ lecture_id: A }))).toHaveLength(1);
    expect(ids(matchFavorites(parseFavorites(JSON.stringify([A, B])), sessions, new Set()).fresh)).toEqual([A, B]);
  });
});
