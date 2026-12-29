import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { hubDesigns } from "./vite.hub-designs.ts";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

const host = process.env.TAURI_DEV_HOST;

/**
 * Bootstrap Icons bringen die Schrift doppelt mit (woff2 + woff). Alle Webansichten, auf denen
 * die App läuft, können woff2 – die woff-Datei (180 kB) bleibt deshalb draußen.
 */
function iconFontWoff2Only(): Plugin {
  return {
    name: "icon-font-woff2-only",
    enforce: "pre",
    transform(code, id) {
      if (!/bootstrap-icons(\.min)?\.css/.test(id)) return null;
      const out = code.replace(/,\s*url\((["']?)[^)"']*\.woff(\?[^)"']*)?\1\)\s*format\((["'])woff\3\)/, "");
      if (out === code) this.warn("woff-Verweis in bootstrap-icons nicht gefunden – Plugin prüfen");
      return out;
    },
  };
}

// https://v2.tauri.app/start/frontend/vite/
export default defineConfig({
  plugins: [iconFontWoff2Only(), hubDesigns(), svelte()],
  // App-Version für Absturzberichte
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  resolve: {
    alias: {
      $lib: fileURLToPath(new URL("./src/lib", import.meta.url)),
      $modules: fileURLToPath(new URL("./src/modules", import.meta.url)),
      $themes: fileURLToPath(new URL("./src/themes", import.meta.url)),
    },
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  build: {
    target: "es2022",
    outDir: "dist",
    emptyOutDir: true,
  },
  test: {
    include: ["src/**/*.test.ts"],
    isolate: false, // eine Umgebung für alle Dateien, viel schneller; Mocks deshalb im Test selbst zurücksetzen
  },
});
