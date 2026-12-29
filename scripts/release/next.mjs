#!/usr/bin/env node
// Nächste Versionsnummer aus den Commits seit dem letzten Tag (semantic-release). Schreibt sie nach
// stdout bzw. als „version=…“ nach $GITHUB_OUTPUT, leer = nichts zu veröffentlichen.
// semantic-release rechnet hier nur (dryRun): Tag und Release legt release.yml an, wenn die App gebaut,
// signiert und getestet ist. Es arbeitet auf dem lokalen Klon und braucht weder Netz noch Rechte.
import { appendFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import semanticRelease from "semantic-release";

const cwd = fileURLToPath(new URL("../../", import.meta.url));
// In der CI nimmt semantic-release sonst Angaben des Workflows statt des lokalen Klons
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CI$|GITHUB_|RUNNER_|GH_)/.test(k)));
const releaseRules = [
  // Beta: Auch ein Bruch bleibt bei 0.x. 1.0.0 von Hand setzen (docs/veroeffentlichen.md).
  { breaking: true, release: "minor" },
  { type: "feat", release: "minor" },
  { type: "fix", release: "patch" },
  { type: "perf", release: "patch" },
  { type: "refactor", release: "patch" },
];
const result = await semanticRelease(
  { branches: ["main"], repositoryUrl: pathToFileURL(cwd).href, tagFormat: "v${version}", dryRun: true, ci: false, plugins: [["@semantic-release/commit-analyzer", { releaseRules }]] },
  { cwd, env, stdout: process.stderr, stderr: process.stderr },
);
const version = result ? result.nextRelease.version : "";
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
console.log(version);
