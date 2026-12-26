import { describe, expect, it } from "vitest";
import { isForeign, siteOf } from "./leaving.svelte";

describe("isForeign", () => {
  const foreign = (url: string, allowed: string[] = []) => isForeign(url, ["hub.example.net"], allowed);
  it("Hub, CCC und c3nav gehören dazu", () => {
    for (const u of ["https://hub.example.net/x", "https://events.ccc.de/congress/2026/", "https://media.ccc.de/v/x", "https://40c3.c3nav.de/l/access/", "mailto:a@example.org"]) expect(foreign(u), u).toBe(false);
  });
  it("alles andere ist fremd, auch wenn es ähnlich aussieht", () => {
    for (const u of ["https://example.org/", "https://ccc.de.example.org/", "https://notccc.de/", "https://events.ccc.de@example.org/", "http://events.ccc.de/", "kaputt"]) expect(foreign(u), u).toBe(true);
  });
  it("erlaubt gilt für genau diese Domain", () => {
    const allowed = [siteOf("https://example.org/pfad?x=1")];
    expect(allowed).toEqual(["https://example.org"]);
    expect(foreign("https://example.org/anders", allowed)).toBe(false);
    expect(foreign("http://example.org/", allowed)).toBe(true);
    expect(foreign("https://www.example.org/", allowed)).toBe(true);
    expect(foreign("foo:bar", ["null"])).toBe(true);
  });
});
