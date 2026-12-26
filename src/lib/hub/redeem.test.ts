import { describe, expect, it } from "vitest";
import { extractRedeemToken, linkEvent } from "./redeem";

const HOSTS = ["events.ccc.de"];

describe("extractRedeemToken", () => {
  it("liest Token aus der Hub-QR-URL", () => {
    expect(extractRedeemToken("https://events.ccc.de/congress/2026/hub/me/redeem_badge/w8v3ezcwtx0i3c8jsyue/", HOSTS)).toBe(
      "w8v3ezcwtx0i3c8jsyue",
    );
  });

  it("akzeptiert Sprachpräfix und manage_badges-Variante", () => {
    expect(extractRedeemToken("https://events.ccc.de/congress/2026/hub/de/me/redeem_badge/abc123def/", HOSTS)).toBe("abc123def");
    expect(extractRedeemToken("https://events.ccc.de/congress/2026/hub/en/me/manage_badges/redeem/abc123def", HOSTS)).toBe(
      "abc123def",
    );
  });

  it("akzeptiert ein nacktes Token", () => {
    expect(extractRedeemToken("  w8v3ezcwtx0i3c8jsyue \n")).toBe("w8v3ezcwtx0i3c8jsyue");
  });

  it("lehnt fremde Hosts, http und Unsinn ab", () => {
    expect(extractRedeemToken("https://evil.example/hub/redeem_badge/abc123def/", HOSTS)).toBeNull();
    expect(extractRedeemToken("http://events.ccc.de/hub/redeem_badge/abc123def/", HOSTS)).toBeNull();
    expect(extractRedeemToken("https://events.ccc.de/congress/2026/hub/wiki/start", HOSTS)).toBeNull();
    expect(extractRedeemToken("hello world")).toBeNull();
    expect(extractRedeemToken("")).toBeNull();
  });
});

describe("linkEvent", () => {
  it("findet die Veranstaltung zum Link", () => {
    const events = [2026, 2025].map((y) => ({ hubBase: `https://events.ccc.de/congress/${y}/hub` }));
    expect(linkEvent(" https://events.ccc.de/congress/2025/hub/me/redeem_badge/abc123def/", events)).toBe(events[1]);
    expect(linkEvent("https://events.ccc.de/congress/2024/hub/me/redeem_badge/abc123def/", events)).toBeNull();
    expect(linkEvent("abc123def", events)).toBeNull();
  });
});
