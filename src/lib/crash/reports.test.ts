import { describe, expect, it } from "vitest";
import { issueUrl, parseNativeReport, scrub, type CrashReport } from "./reports.svelte";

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
  it("Rust: Ort und Meldung", () => {
    const r = parseNativeReport("rust", "time=5\nthread=main\npanicked at src/lib.rs:3:5:\nboom");
    expect(r.message).toBe("panicked at src/lib.rs:3:5: boom");
  });
});

describe("issueUrl", () => {
  it("baut ein vorbefülltes Issue", () => {
    const r: CrashReport = { id: "1", at: 0, source: "js", message: "TypeError: x", stack: "s", route: "/schedule", event: "39c3", version: "0.1.0", platform: "android", seen: false };
    const u = new URL(issueUrl(r));
    expect(u.origin + u.pathname).toBe("https://github.com/Leaced/hub-app/issues/new");
    expect(u.searchParams.get("title")).toBe("Absturz: TypeError: x");
    expect(u.searchParams.get("body")).toContain("39c3");
  });
});
