import { describe, expect, it } from "vitest";
import { shareLink } from "./links";

describe("shareLink", () => {
  const hubBase = "https://events.ccc.de/congress/2026/hub";
  it("lässt die Sprache weg, sonst bleibt die Adresse", () => {
    expect(shareLink({ hubBase }, `${hubBase}/de/event/x/`)).toBe(`${hubBase}/event/x/`);
    expect(shareLink({ hubBase }, `${hubBase}/en/assembly/de/`)).toBe(`${hubBase}/assembly/de/`);
    expect(shareLink({ hubBase }, `${hubBase}/event/x/`)).toBe(`${hubBase}/event/x/`);
    expect(shareLink({ hubBase }, "https://example.org/de/")).toBe("https://example.org/de/");
  });
});
