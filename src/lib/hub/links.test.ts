import { describe, expect, it } from "vitest";
import { webLinks } from "./links";

describe("webLinks", () => {
  it("liest link und name aus der API und lässt weg, was sich nicht öffnen lässt", () => {
    const odd = [
      { link_type: "website", link: "https://example.org/", name: "Seite" },
      { link_type: "website", link: " https://example.org/2 ", name: "" },
      { link: "javascript:alert(1)", name: "x" },
      { link: "c3nav://abc", name: "Karte" },
      { url: "https://example.org/alt" },
      null,
    ] as unknown as Parameters<typeof webLinks>[0];
    expect(webLinks(odd)).toEqual([
      { url: "https://example.org/", title: "Seite" },
      { url: "https://example.org/2", title: "" },
    ]);
    expect(webLinks(undefined)).toEqual([]);
  });
});
