import { describe, expect, it } from "vitest";
import { ApiError } from "$lib/api/client";
import { errorText, isNetworkError } from "./errors";
import { TimeoutError } from "./net";

describe("errorText", () => {
  it("macht aus Netzfehlern eine kurze Meldung ohne Adresse", () => {
    const raw = "error sending request for url (https://api.events.ccc.de/congress/2026/events/3d6b037e-68b6-427c-92ba-2e8645348c6e/favorite/)";
    for (const e of [raw, new Error(raw), new TypeError("Failed to fetch"), new TimeoutError()]) {
      expect(isNetworkError(e)).toBe(true);
      expect(errorText(e)).toMatch(/^(Keine Verbindung|No connection)\.$/);
    }
  });
  it("erklärt einen überlasteten Hub", () => {
    expect(errorText(new ApiError(503, "HTTP 503"))).toMatch(/überlastet|overloaded/);
    expect(errorText(new ApiError(503, "Wartung", [{ detail: "Wartung" }]))).toBe("Wartung");
  });
  it("lässt Meldungen des Hubs stehen, Adressen fallen weg", () => {
    expect(errorText(new ApiError(500, "Connection to database lost"))).toBe("Connection to database lost");
    expect(errorText(new Error("HTTP 502"))).toBe("HTTP 502");
    expect(errorText(new Error("Kaputt: https://example.org/a/b?c=d"))).toBe("Kaputt:");
    expect(errorText(new Error(""))).not.toBe("");
  });
});
