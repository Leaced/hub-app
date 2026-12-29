import { describe, expect, it } from "vitest";
import { parseNativeReport, scrub } from "./reports.svelte";

describe("scrub", () => {
  it("entfernt Tokens", () => {
    expect(scrub("Authorization: Bearer abc.def-123 ok")).toBe("Authorization: Bearer *** ok");
    expect(scrub("GET /x?token=geheim&a=1")).toBe("GET /x?token=***&a=1");
    expect(scrub("fehler mit hubtoken123456 drin", ["hubtoken123456"])).toBe("fehler mit *** drin");
  });
});

describe("parseNativeReport", () => {
  it("liest Kopfzeilen und Meldung (Android)", () => {
    const r = parseNativeReport("android", "time=1700000000\nthread=main\nandroid=35\njava.lang.IllegalStateException: kaputt\n\tat de.x.Y(Y.kt:1)");
    expect(r.at).toBe(1_700_000_000_000);
    expect(r.message).toBe("java.lang.IllegalStateException: kaputt");
    expect(r.stack).toContain("thread=main");
    expect(r.stack).toContain("Y.kt:1");
  });
});
