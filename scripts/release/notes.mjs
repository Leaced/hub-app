/**
 * Changelog aus Conventional Commits (rein, Tests in src/lib/release-notes.test.ts). Rubriken und Aufbau
 * wie conventional-changelog (Preset „conventionalcommits“), das auch semantic-release benutzt.
 *
 * CHANGELOG.md, GitHub und F-Droid auf Englisch: die Betreffzeile. Für F-Droid auf Deutsch gilt die Zeile
 * „Changelog-de: …“ am Ende des Commits, sonst ebenfalls die Betreffzeile.
 * Bis 0.4.0 waren die Commits deutsch: Deren englische Fassung steht in en.json (nach Commit).
 */

const HEADER = /^(?<type>[a-z]+)(?:\((?<scope>[^)]*)\))?(?<breaking>!)?:\s*(?<subject>.+)$/i;
const SECTIONS = {
  feat: "Features",
  fix: "Bug Fixes",
  perf: "Performance Improvements",
  revert: "Reverts",
  refactor: "Code Refactoring",
  docs: "Documentation",
  style: "Styles",
  test: "Tests",
  build: "Build System",
  ci: "Continuous Integration",
  chore: "Miscellaneous Chores",
};

/**
 * @param {{ message: string, hash?: string }} commit
 * @param {Record<string, string>} [translations]
 */
export function parseCommit({ message, hash = "" }, translations = {}) {
  const g = message.split("\n")[0].trim().match(HEADER)?.groups;
  if (!g) return null;
  return {
    type: g.type.toLowerCase(),
    scope: g.scope ?? "",
    breaking: !!g.breaking || /^BREAKING[ -]CHANGE:/m.test(message),
    hash,
    en: translations[hash.slice(0, 7)] ?? g.subject,
    de: message.match(/^Changelog-de:[ \t]*(.+)$/im)?.[1].trim() ?? g.subject,
  };
}

/**
 * @param {{ message: string, hash?: string }[]} commits neueste zuerst
 * @param {{ repo?: string, translations?: Record<string, string> }} [options]
 * @returns {{ de: string, en: string, full: string }} Texte für F-Droid (ohne Auszeichnung) und Markdown für GitHub
 */
export function buildNotes(commits, { repo = "", translations = {} } = {}) {
  // Wie conventional-changelog: Andere Formate und die Veröffentlichung selbst stehen nicht im Changelog
  const list = commits.map((c) => parseCommit(c, translations)).filter((c) => c && SECTIONS[c.type] && !(c.type === "chore" && c.scope === "release"));
  const groups = [["⚠ BREAKING CHANGES", list.filter((c) => c.breaking)], ...Object.entries(SECTIONS).map(([type, title]) => [title, list.filter((c) => c.type === type)])].filter(([, cs]) => cs.length);

  const plain = (lang) => groups.map(([title, cs]) => [`${title}:`, ...cs.map((c) => `* ${c.scope ? `${c.scope}: ` : ""}${c[lang]}`)].join("\n")).join("\n\n");
  const link = (c) => (c.hash ? ` ([${c.hash.slice(0, 7)}](${repo}/commit/${c.hash}))` : "");
  const markdown = groups.map(([title, cs]) => `### ${title}\n\n${cs.map((c) => `* ${c.scope ? `**${c.scope}:** ` : ""}${c.en}${link(c)}`).join("\n")}`).join("\n\n");
  return { de: plain("de"), en: plain("en"), full: markdown };
}
