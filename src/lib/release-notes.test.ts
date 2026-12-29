import { describe, expect, it } from "vitest";
// @ts-expect-error reines JavaScript ohne Typen (scripts/release)
import { buildNotes, FDROID_MAX, parseCommit } from "../../scripts/release/notes.mjs";

const c = (message: string, hash = "abcdef1234") => ({ message, hash });

describe("parseCommit", () => {
  it("liest Art, Bereich, Bruch und deutschen Text", () => {
    expect(parseCommit(c("feat(exchanges)!: filters\n\nText\n\nChangelog-de: Filter\nCo-Authored-By: x"))).toMatchObject({ type: "feat", scope: "exchanges", breaking: true, en: "filters", de: "Filter" });
  });
  it("alte deutsche Commits: Englisch aus der Tabelle; andere Formate bleiben ganz", () => {
    expect(parseCommit(c("fix: Absturz"), { abcdef1: "crash" })).toMatchObject({ en: "crash", de: "Absturz" });
    expect(parseCommit(c("Grundgerüst: Tauri"))).toMatchObject({ type: "", en: "Grundgerüst: Tauri" });
  });
});

describe("buildNotes", () => {
  it("gruppiert, ohne Internes, Abhängigkeiten und Veröffentlichungen in F-Droid", () => {
    const n = buildNotes([c("chore(release): 0.4.0"), c("ci: Cache"), c("fix(deps): x auf 2"), c("fix: crash"), c("feat(exchanges): filters\n\nChangelog-de: Filter")], { repo: "https://x" });
    expect(n.de).toBe("Neu:\n- exchanges: Filter\n\nBehoben:\n- crash");
    expect(n.en).toBe("Added:\n- exchanges: filters\n\nFixed:\n- crash");
    expect(n.full).toContain("### Added\n\n- exchanges: filters ([abcdef1](https://x/commit/abcdef1234))");
    expect(n.full).toContain("### Internal\n\n- ci: Cache");
    expect(n.full).toContain("fix(deps): x auf 2");
    expect(n.full).not.toContain("0.4.0");
  });
  it("bleibt unter der Grenze von F-Droid und nennt den Rest", () => {
    const { de } = buildNotes(Array.from({ length: 40 }, (_, i) => c(`feat: Neuerung Nummer ${i} mit etwas Text`)));
    expect(de.length).toBeLessThanOrEqual(FDROID_MAX);
    const shown = de.match(/^- /gm)!.length;
    expect(de).toContain(`${40 - shown} weitere, siehe CHANGELOG.md`);
  });
  it("nur Internes", () => expect(buildNotes([c("ci: x")]).de).toBe("Nur interne Änderungen"));
});
