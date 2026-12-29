import { describe, expect, it } from "vitest";
// @ts-expect-error reines JavaScript ohne Typen (scripts/release)
import { buildNotes, parseCommit } from "../../scripts/release/notes.mjs";

const c = (message: string, hash = "abcdef1234") => ({ message, hash });

describe("parseCommit", () => {
  it("liest Art, Bereich, Bruch und deutschen Text", () => {
    expect(parseCommit(c("feat(exchanges)!: filters\n\nText\n\nChangelog-de: Filter\nCo-Authored-By: x"))).toMatchObject({ type: "feat", scope: "exchanges", breaking: true, en: "filters", de: "Filter" });
  });
  it("alte deutsche Commits: Englisch aus der Tabelle", () => {
    expect(parseCommit(c("fix: Absturz"), { abcdef1: "crash" })).toMatchObject({ en: "crash", de: "Absturz" });
  });
  it("andere Formate gehören nicht dazu", () => expect(parseCommit(c("Grundgerüst: Tauri"))).toBeNull());
});

describe("buildNotes", () => {
  const n = buildNotes([c("chore(release): 0.4.0"), c("Merge x"), c("ci: cache"), c("fix: crash"), c("feat(exchanges)!: filters\n\nChangelog-de: Filter")], { repo: "https://x" });
  it("Rubriken wie conventional-changelog, in fester Reihenfolge", () => {
    expect(n.full.match(/^### .+$/gm)).toEqual(["### ⚠ BREAKING CHANGES", "### Features", "### Bug Fixes", "### Continuous Integration"]);
    expect(n.full).toContain("### Features\n\n* **exchanges:** filters ([abcdef1](https://x/commit/abcdef1234))");
    expect(n.full).not.toMatch(/0\.4\.0|Merge/);
  });
  it("F-Droid: alles, ohne Auszeichnung und Links", () => {
    expect(n.en).toBe("⚠ BREAKING CHANGES:\n* exchanges: filters\n\nFeatures:\n* exchanges: filters\n\nBug Fixes:\n* crash\n\nContinuous Integration:\n* cache");
    expect(n.de).toContain("Features:\n* exchanges: Filter");
  });
});
