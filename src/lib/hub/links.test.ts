import { describe, expect, it } from "vitest";
import { reportLink, shareLink, webLinks } from "./links";

describe("shareLink", () => {
  const hubBase = "https://events.ccc.de/congress/2026/hub";
  it("lässt die Sprache weg, sonst bleibt die Adresse", () => {
    expect(shareLink({ hubBase }, `${hubBase}/de/event/x/`)).toBe(`${hubBase}/event/x/`);
    expect(shareLink({ hubBase }, `${hubBase}/en/assembly/de/`)).toBe(`${hubBase}/assembly/de/`);
    expect(shareLink({ hubBase }, `${hubBase}/event/x/`)).toBe(`${hubBase}/event/x/`);
    expect(shareLink({ hubBase }, "https://example.org/de/")).toBe("https://example.org/de/");
  });
});

describe("reportLink", () => {
  it("baut dieselbe Adresse wie der Hub, egal ob die Seite mit oder ohne Sprache angegeben ist", () => {
    const hubBase = "https://events.ccc.de/congress/2026/hub";
    const slug = "40c3-3955-they-can-t-stop-the-signal";
    const want =
      "https://events.ccc.de/congress/2026/hub/de/report/?kind=url&kind_data=https%3A%2F%2Fevents.ccc.de%2Fcongress%2F2026%2Fhub%2Fde%2Fevent%2F40c3-3955-they-can-t-stop-the-signal%2F&next=%2Fcongress%2F2026%2Fhub%2Fde%2Fevent%2F40c3-3955-they-can-t-stop-the-signal%2F&lookup_key=40c3-3955-they-can-t-stop-the-signal";
    expect(reportLink({ hubBase }, "de", `${hubBase}/event/${slug}/`, slug)).toBe(want);
    expect(reportLink({ hubBase }, "de", `${hubBase}/en/event/${slug}/`, slug)).toBe(want);
  });
});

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
