import { describe, expect, it } from "vitest";
import { deriveFromUrl } from "./discover";

describe("deriveFromUrl", () => {
  it("leitet API aus einer Hub-Seite ab", () => {
    expect(deriveFromUrl("https://events.ccc.de/congress/2025/hub/de/assemblies/")).toEqual({
      hubBase: "https://events.ccc.de/congress/2025/hub",
      apiBase: "https://api.events.ccc.de/congress/2025",
    });
  });
  it("lehnt fremde Domains, http und Zugangsdaten ab", () => {
    expect(deriveFromUrl("https://example.org/hub")).toBeNull();
    expect(deriveFromUrl("https://evilccc.de/hub")).toBeNull();
    expect(deriveFromUrl("http://events.ccc.de/congress/2025/hub")).toBeNull();
    expect(deriveFromUrl("https://user:pw@events.ccc.de/hub")).toBeNull();
    expect(deriveFromUrl("")).toBeNull();
  });
});
