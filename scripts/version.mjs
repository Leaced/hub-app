#!/usr/bin/env node
// Versionsnummer an allen Stellen setzen bzw. prüfen.
//   node scripts/version.mjs 0.3.0    setzen
//   node scripts/version.mjs --check  sind alle gleich? Gibt „version=…“ und „code=…“ aus.
// Eine neue Nummer auf main veröffentlicht die App (.github/workflows/release.yml).
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
/** Datei → Stellen; Gruppe 2 ist die Nummer */
const PLACES = {
  "package.json": [/^(\s*"version": ")([^"]+)/m],
  "package-lock.json": [/^(\s*"version": ")([^"]+)/m, /("": \{\s*"name": "hub-companion",\s*"version": ")([^"]+)/],
  "src-tauri/tauri.conf.json": [/^(\s*"version": ")([^"]+)/m],
  "src-tauri/Cargo.toml": [/^(version = ")([^"]+)/m],
  "src-tauri/core/Cargo.toml": [/^(version = ")([^"]+)/m],
  "src-tauri/Cargo.lock": [/(name = "hub-companion"\nversion = ")([^"]+)/, /(name = "hub-companion-core"\nversion = ")([^"]+)/],
};
/** wie Tauri den versionCode bildet */
const codeOf = (v) => v.split(".").reduce((n, p) => n * 1000 + Number(p), 0);

const [arg] = process.argv.slice(2);
if (arg === "--check") {
  const found = Object.entries(PLACES).flatMap(([file, list]) => {
    const text = readFileSync(new URL(file, root), "utf8");
    return list.map((re) => ({ file, version: text.match(re)?.[2] }));
  });
  const { version } = found[0];
  const wrong = found.filter((f) => f.version !== version);
  if (!version || wrong.length) {
    console.error(`Versionen passen nicht zusammen (package.json: ${version}):`, wrong);
    process.exit(1);
  }
  console.log(`version=${version}\ncode=${codeOf(version)}`);
} else if (/^\d+\.\d{1,3}\.\d{1,3}$/.test(arg ?? "")) {
  for (const [file, list] of Object.entries(PLACES)) {
    const url = new URL(file, root);
    let text = readFileSync(url, "utf8");
    for (const re of list) {
      if (!re.test(text)) throw new Error(`Keine Versionsnummer gefunden: ${file}`);
      text = text.replace(re, (_, before) => before + arg);
    }
    writeFileSync(url, text);
  }
  console.log(`Version ${arg}. Jetzt noch die Neuerungen eintragen:\n  fdroid/metadata/de.leaced.hubcompanion/{de-DE,en-US}/changelogs/${codeOf(arg)}.txt`);
} else {
  console.error("Aufruf: node scripts/version.mjs <x.y.z> | --check");
  process.exit(1);
}
