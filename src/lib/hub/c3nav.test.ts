import { describe, expect, it } from "vitest";
import { c3navSlugs, explicitLink, isC3navUrl } from "./c3nav";


describe("c3navSlugs", () => {
  it("nichts Brauchbares → keine Kennung", () => {
    expect(c3navSlugs({ id: "x", slug: "../a", name: "?" })).toEqual([]);
  });
});

describe("explicitLink", () => {
  it("findet Ortslinks in Links und Texten, nicht die Startseite oder fremde Seiten", () => {
    expect(explicitLink({ links: [{ url: "https://40c3.c3nav.de/" }, { url: "https://40c3.c3nav.de/l/cms/" }] })).toBe("https://40c3.c3nav.de/l/cms/");
    expect(explicitLink({ texts: ["Start: [→ c3nav](https://39c3.c3nav.de/l/c:0:179.55:184.69/)_"] })).toBe("https://39c3.c3nav.de/l/c:0:179.55:184.69/");
    expect(explicitLink({ links: [{ url: "https://evilc3nav.de/l/x/" }], texts: ["http://40c3.c3nav.de/l/x/"] })).toBeNull();
    expect(isC3navUrl("https://40c3.c3nav.de.example.org/l/x")).toBe(false);
  });
});
