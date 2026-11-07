import { describe, expect, it } from "vitest";
import { deriveFromUrl, scanCandidates } from "./discover";

describe("deriveFromUrl", () => {
  it("leitet API aus einer Hub-Seite ab", () => {
    expect(deriveFromUrl("https://events.ccc.de/congress/2025/hub/de/assemblies/")).toEqual({
      hubBase: "https://events.ccc.de/congress/2025/hub",
      apiBase: "https://api.events.ccc.de/congress/2025",
    });
  });
  it("ergänzt https und /hub", () => {
    expect(deriveFromUrl("events.ccc.de/easterhegg/2026")).toEqual({
      hubBase: "https://events.ccc.de/easterhegg/2026/hub",
      apiBase: "https://api.events.ccc.de/easterhegg/2026",
    });
  });
  it("versteht API-Adressen", () => {
    expect(deriveFromUrl("https://api.events.ccc.de/congress/2025/v2/conference/")).toEqual({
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

describe("scanCandidates", () => {
  it("prüft congress, camp und easterhegg rund um das aktuelle Jahr", () => {
    const hubs = scanCandidates(new Date("2026-11-07")).map((c) => c.hubBase);
    expect(hubs).toContain("https://events.ccc.de/easterhegg/2027/hub");
    expect(hubs).toContain("https://events.ccc.de/camp/2026/hub");
    expect(hubs).toContain("https://events.ccc.de/congress/2025/hub");
    expect(hubs).toHaveLength(9);
  });
});
