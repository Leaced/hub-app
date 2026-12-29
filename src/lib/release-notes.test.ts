import { describe, expect, it } from "vitest";
// @ts-expect-error reines JavaScript ohne Typen (scripts/release)
import { buildNotes, FDROID_MAX, parseCommit } from "../../scripts/release/notes.mjs";

const c = (message: string, hash = "abcdef1234") => ({ message, hash });

describe("parseCommit", () => {
  it("liest Art, Bereich, Bruch und englischen Text", () => {
    expect(parseCommit(c("feat(exchanges)!: Filter\n\nText\n\nChangelog-en: filters\nCo-Authored-By: x"))).toMatchObject({ type: "feat", scope: "exchanges", breaking: true, subject: "Filter", en: "filters" });
  });
  it("Übersetzung nach Commit, wenn die Zeile fehlt; andere Formate bleiben ganz", () => {
    expect(parseCommit(c("fix: Absturz"), { abcdef1: "crash" }).en).toBe("crash");
    expect(parseCommit(c("Grundgerüst: Tauri"))).toMatchObject({ type: "", subject: "Grundgerüst: Tauri" });
  });
});

describe("buildNotes", () => {
  it("gruppiert, ohne Internes, Abhängigkeiten und Veröffentlichungen in F-Droid", () => {
    const n = buildNotes([c("chore(release): 0.4.0"), c("ci: Cache"), c("fix(deps): x auf 2"), c("fix: Absturz"), c("feat(exchanges): Filter\n\nChangelog-en: filters")], { repo: "https://x" });
    expect(n.de).toBe("Neu:\n- exchanges: Filter\n\nBehoben:\n- Absturz");
    expect(n.en).toBe("Added:\n- exchanges: filters\n\nFixed:\n- Absturz");
    expect(n.full).toContain("### Neu\n\n- exchanges: Filter ([abcdef1](https://x/commit/abcdef1234))");
    expect(n.full).toContain("### Intern\n\n- ci: Cache");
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
