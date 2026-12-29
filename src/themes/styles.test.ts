import postcss from "postcss";
import { describe, expect, it } from "vitest";

const sources: Record<string, string> = import.meta.glob(["../**/*.{svelte,css,ts}", "!../themes/hub/**", "!../**/*.test.ts"], { query: "?raw", import: "default", eager: true });
const files = Object.entries(sources).map(([path, text]) => ({ name: path.replace("../", "").replace(/^\.\//, "themes/"), text }));

/** Nur Designs legen Farben fest (hub-design.ts rechnet die des Hubs um) */
const THEMES = /^themes\/(base|hub|40c3-light)\.css$|^themes\/hub-design\.ts$/;
const NAMES = "white|black|gr[ae]y|silver|red|green|blue|yellow|orange|purple|pink|brown|cyan|magenta";
const COLOR = new RegExp(`["'\\s:(,]#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\\b(?!["/])|\\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch)\\(|(?:color|background|border[a-z-]*|outline|fill|stroke|shadow)["']?\\s*[:=]\\s*["']?[^;"']*\\b(?:${NAMES})\\b`, "i");

describe("Stile", () => {
  it("kennt alle Dateien", () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files.map((f) => f.name)).toEqual(expect.arrayContaining(["themes/base.css", "themes/components.css", "lib/ui/Button.svelte"]));
    expect(files.find((f) => f.name === "themes/base.css")?.text).toContain("--c-bg");
  });

  it("keine festen Farben außerhalb der Designs", () => {
    const found = files
      .filter((f) => !THEMES.test(f.name))
      .flatMap((f) =>
        f.text
          .replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|^\s*\/\/.*$/gm, (c) => c.replace(/[^\n]/g, " "))
          .split("\n")
          .map((line, i) => ({ line, at: `${f.name}:${i + 1}` })),
      )
      .filter(({ line }) => COLOR.test(line.replace(/--c-(?:white|black)/g, "")))
      .map(({ line, at }) => `${at} ${line.trim()}`);
    expect(found).toEqual([]);
  });

  it("gemeinsame Stile stehen nur einmal da (themes/components.css)", () => {
    const seen = new Map<string, string[]>();
    for (const f of files.filter((x) => /\.(svelte|css)$/.test(x.name))) {
      const css = f.name.endsWith(".css") ? f.text : (f.text.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "");
      postcss.parse(css).walkRules((rule) => {
        const decls = rule.nodes.filter((n) => n.type === "decl").map((d) => `${d.prop}: ${d.value}`);
        if (decls.length < 4) return;
        const key = decls.sort().join("; ");
        seen.set(key, [...(seen.get(key) ?? []), `${f.name} ${rule.selector}`]);
      });
    }
    expect([...seen.values()].filter((v) => v.length > 1)).toEqual([]);
  });
});
