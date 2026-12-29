#!/usr/bin/env node
// Erzeugt CHANGELOG.md und die Neuerungen für F-Droid aus den Commits zwischen den Versions-Tags.
//   node scripts/release/changelog.mjs           alle veröffentlichten Versionen neu erzeugen
//   node scripts/release/changelog.mjs 0.4.0     dazu die nächste Version aus den Commits seit dem letzten Tag
// Braucht nur Node und Git, keine Pakete. Die Dateien nie von Hand ändern.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildNotes } from "./notes.mjs";

const REPO = "https://github.com/Leaced/hub-app";
const root = fileURLToPath(new URL("../../", import.meta.url));
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
const translations = JSON.parse(readFileSync(new URL("./en.json", import.meta.url), "utf8"));

const next = process.argv[2];
if (next && !/^\d+\.\d{1,3}\.\d{1,3}$/.test(next)) throw new Error("Aufruf: node scripts/release/changelog.mjs [x.y.z]");

const versions = git("tag", "--list", "v*", "--sort=version:refname", "--merged", "HEAD")
  .split("\n")
  .filter((t) => /^v\d+\.\d+\.\d+$/.test(t))
  .map((tag) => ({ version: tag.slice(1), ref: tag, date: git("log", "-1", "--format=%cs", tag).trim() }));
if (next && !versions.some((v) => v.version === next)) versions.push({ version: next, ref: "HEAD", date: new Date().toISOString().slice(0, 10) });

const sections = versions.map(({ version, ref, date }, i) => {
  const range = i ? `${versions[i - 1].ref}..${ref}` : ref;
  const commits = git("log", "--no-merges", "--format=%H%x1f%B%x1e", range)
    .split("\x1e")
    .map((x) => x.trim().split("\x1f"))
    .filter(([hash]) => hash)
    .map(([hash, message]) => ({ hash, message }));
  const notes = buildNotes(commits, { repo: REPO, translations });
  const code = version.split(".").reduce((n, p) => n * 1000 + Number(p), 0); // wie scripts/version.mjs
  for (const [lang, text] of [["de-DE", notes.de], ["en-US", notes.en]]) {
    const dir = `${root}fdroid/metadata/de.leaced.hubcompanion/${lang}/changelogs`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/${code}.txt`, `${text}\n`);
  }
  const title = i ? `[${version}](${REPO}/compare/v${versions[i - 1].version}...v${version})` : version;
  return `## ${title} (${date})\n\n${notes.full}\n`;
});
writeFileSync(`${root}CHANGELOG.md`, `# Changelog\n\nGenerated from the commits (\`scripts/release\`), do not edit by hand.\n\n${sections.reverse().join("\n")}`);
