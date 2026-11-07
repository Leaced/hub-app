import { describe, expect, it } from "vitest";
import { features, interpretFeatureResponse, moduleAvailable } from "./features.svelte";

describe("interpretFeatureResponse", () => {
  it("Weiterleitung = verfügbar, Infoseite/Fehler = nicht, sonst unklar", () => {
    expect(interpretFeatureResponse(302)).toBe(true);
    expect(interpretFeatureResponse(0, "opaqueredirect")).toBe(true);
    expect(interpretFeatureResponse(200)).toBe(false);
    expect(interpretFeatureResponse(500)).toBe(false);
    expect(interpretFeatureResponse(404)).toBeUndefined();
  });
});

describe("moduleAvailable", () => {
  it("blendet nur sicher fehlende Funktionen aus", () => {
    features.eventId = "40c3";
    features.flags = { bulletin_board: false, "data:assemblies": true };
    expect(moduleAvailable("board", "40c3")).toBe(false);
    expect(moduleAvailable("assemblies", "40c3")).toBe(true);
    expect(moduleAvailable("wiki", "40c3")).toBe(true); // unklar → anzeigen
    expect(moduleAvailable("settings", "40c3")).toBe(true);
    expect(moduleAvailable("board", "39c3")).toBe(true); // andere Veranstaltung noch nicht geprüft
  });
});
