/**
 * Designs des Hubs einbinden: Jede Datei in src/themes/hub/themes/ (SCSS aus dem Hub-Quellcode oder
 * die fertige CSS-Datei) wird beim Bauen zu einem Design der App. Umrechnung: src/themes/hub-design.ts.
 *
 *   import { hubDesigns } from "virtual:hub-designs"   Liste mit ID, Name, hell/dunkel (samt CSS)
 */
import type { Plugin } from "vite";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import * as sass from "sass";
import { convertHubDesign, designLabel, type HubDesign } from "./src/themes/hub-design.ts";

const MODULE = "virtual:hub-designs";
const CSS = "virtual:hub-designs.css";
const HUB_DIR = fileURLToPath(new URL("./src/themes/hub", import.meta.url));

/** Schriften, deren Datei mitkopiert wurde (src/themes/hub/static/…). Ohne Datei greift die Ersatzschrift. */
function bundledFonts(fonts: string[]): string[] {
  return fonts.flatMap((rule) => {
    const src = [...rule.matchAll(/url\((["']?)([^"')?#]+)[^)]*\)(?:\s*format\([^)]*\))?/g)]
      // Pfade gelten ab static/plainui/themes/<id>.css, z. B. ../39c3/fonts/…
      .map((m) => ({ path: posix.join("static/themes", m[2]), format: m[0].match(/format\([^)]*\)/)?.[0] ?? "" }))
      .filter((f) => f.path.startsWith("static/") && !f.path.includes("bootstrap-icons") && existsSync(join(HUB_DIR, f.path)));
    if (!src.length) return [];
    // woff2 können alle Webansichten, die übrigen Formate wären nur Ballast
    const best = src.find((f) => f.path.endsWith(".woff2")) ?? src[0];
    const rest = rule.slice(rule.indexOf("{") + 1, rule.lastIndexOf("}")).split(";").filter((d) => d.trim() && !/^\s*(src|font-display)\s*:/.test(d));
    return `@font-face{${rest.join(";")};font-display:swap;src:url("/src/themes/hub/${best.path}") ${best.format}}`;
  });
}

export function readHubDesigns(): { id: string; file: string; design: HubDesign }[] {
  const dir = join(HUB_DIR, "themes");
  const files = readdirSync(dir).filter((f) => /^[a-z0-9][a-z0-9-]*\.(scss|css)$/i.test(f));
  // Liegt ein Design doppelt da, zählt der Quelltext
  const chosen = files.filter((f) => extname(f) === ".scss" || !files.includes(basename(f, ".css") + ".scss"));
  return chosen.sort().map((f) => {
    const file = join(dir, f);
    try {
      // Meldungen über veraltete Sass-Schreibweisen betreffen den Hub, nicht die App
      const css = extname(f) === ".scss" ? sass.compile(file, { logger: sass.Logger.silent }).css : readFileSync(file, "utf8");
      return { id: basename(f, extname(f)).toLowerCase(), file, design: convertHubDesign(css) };
    } catch (e) {
      throw new Error(`Hub-Design ${f}: ${e instanceof Error ? e.message : String(e)}`);
    }
  });
}

export function hubDesigns(): Plugin {
  let cache: ReturnType<typeof readHubDesigns> | null = null;
  const designs = () => (cache ??= readHubDesigns());
  return {
    name: "hub-designs",
    buildStart: () => void (cache = null),
    resolveId: (id) => (id === MODULE || id === CSS ? "\0" + id : null),
    load(id) {
      if (id === "\0" + MODULE) {
        const list = designs().map((d) => ({ id: d.id, label: designLabel(d.id), scheme: d.design.scheme }));
        return `import "${CSS}";\nexport const hubDesigns = ${JSON.stringify(list)};`;
      }
      if (id !== "\0" + CSS) return null;
      // Verwandte Designs bringen dieselben Schriften mit
      const fonts = new Set(designs().flatMap((d) => bundledFonts(d.design.fonts)));
      const themes = designs().map(({ id: name, design }) => {
        const vars = Object.entries(design.tokens).map(([k, v]) => `${k}:${v}`);
        return `[data-theme="${name}"]{${[...vars, `color-scheme:${design.scheme}`].join(";")}}`;
      });
      return [...fonts, ...themes].join("\n");
    },
    // „npm run dev“: geänderte und neue Dateien gleich zeigen
    configureServer(server) {
      const changed = (path: string) => {
        if (!path.startsWith(HUB_DIR)) return;
        cache = null;
        for (const m of [MODULE, CSS]) {
          const node = server.moduleGraph.getModuleById("\0" + m);
          if (node) server.moduleGraph.invalidateModule(node);
        }
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.add(dirname(HUB_DIR));
      for (const ev of ["add", "change", "unlink"] as const) server.watcher.on(ev, changed);
    },
  };
}
