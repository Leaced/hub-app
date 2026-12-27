import { describe, expect, it } from "vitest";
import { EXTRA_SCOPES, extractToken, missingScopes, NEEDED_SCOPES } from "./token";

const TOKEN = "c3hub_" + "aB3".repeat(16) + "xY";

describe("extractToken", () => {
  it("findet den Token in der Meldung des Hubs", () => {
    expect(extractToken(`API Token erstellt, dieser wird nur einmalig hier angezeigt: ${TOKEN}`)).toBe(TOKEN);
    expect(extractToken(` ${TOKEN}\n`)).toBe(TOKEN);
  });
  it("lässt andere Formate stehen (ältere Hubs)", () => {
    expect(extractToken(" abc-123 ")).toBe("abc-123");
    expect(extractToken("  ")).toBe("");
  });
});

describe("missingScopes", () => {
  it("nennt nur, was die App braucht", () => {
    // Vorauswahl der Token-Seite: Es fehlt genau das, was die Anleitung nennt
    const initial = ["openid", "profile", "read_public", "read_private", "read_favorites"];
    expect(missingScopes(initial).sort()).toEqual(EXTRA_SCOPES.map((s) => s.scope).sort());
    expect(missingScopes([...NEEDED_SCOPES, "email"])).toEqual([]);
  });
  it("meldet nichts, wenn der Hub keine Berechtigungen nennt", () => {
    expect(missingScopes(undefined)).toEqual([]);
  });
});
