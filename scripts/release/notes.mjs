/**
 * Changelog aus Conventional Commits (rein, Tests in src/lib/release-notes.test.ts).
 * CHANGELOG.md, GitHub und F-Droid auf Englisch: die Betreffzeile. Für F-Droid auf Deutsch gilt die Zeile
 * „Changelog-de: …“ am Ende des Commits, sonst ebenfalls die Betreffzeile.
 * Bis 0.4.0 waren die Commits deutsch: Deren englische Fassung steht in en.json (nach Commit).
 */

/** F-Droid zeigt höchstens 500 Zeichen, eins davon ist der Zeilenumbruch am Ende */
export const FDROID_MAX = 499;

const HEADER = /^(?<type>[a-z]+)(?:\((?<scope>[^)]*)\))?(?<breaking>!)?:\s*(?<subject>.+)$/i;
/** Was Nutzer betrifft, in dieser Reihenfolge. Alles andere steht nur in der CHANGELOG.md. */
const SECTIONS = [
  { types: ["feat"], de: "Neu", en: "Added" },
  { types: ["fix"], de: "Behoben", en: "Fixed" },
  { types: ["perf", "refactor"], de: "Geändert", en: "Changed" },
];
const sectionOf = (c) => (c.scope === "deps" ? undefined : SECTIONS.find((s) => s.types.includes(c.type)));

/**
 * @param {{ message: string, hash?: string }} commit
 * @param {Record<string, string>} [translations]
 */
export function parseCommit({ message, hash = "" }, translations = {}) {
  const header = message.split("\n")[0].trim();
  const g = header.match(HEADER)?.groups;
  const subject = g?.subject ?? header;
  const en = translations[hash.slice(0, 7)] ?? subject;
  const de = message.match(/^Changelog-de:[ \t]*(.+)$/im)?.[1].trim() ?? subject;
  return { type: g?.type.toLowerCase() ?? "", scope: g?.scope ?? "", breaking: !!g?.breaking || /^BREAKING[ -]CHANGE:/m.test(message), mark: g ? header.slice(0, -subject.length) : "", hash, en, de };
}

const isRelease = (c) => c.type === "chore" && c.scope === "release";
const label = (c, text) => (c.scope ? `${c.scope}: ${text}` : text);

/** Text für F-Droid: ganze Zeilen, solange sie passen, danach die Zahl der übrigen */
function fdroid(list, lang, max) {
  const items = SECTIONS.flatMap((s) => list.filter((c) => sectionOf(c) === s).map((c) => ({ head: `${s[lang]}:`, line: `- ${label(c, c[lang])}` })));
  if (!items.length) return lang === "en" ? "Internal changes only" : "Nur interne Änderungen";
  const render = (n) => {
    const out = [];
    items.slice(0, n).forEach((item, i) => {
      if (item.head !== items[i - 1]?.head) out.push(...(i ? [""] : []), item.head);
      out.push(item.line);
    });
    const rest = items.length - n;
    if (rest) out.push("", lang === "en" ? `${rest} more, see CHANGELOG.md` : `${rest} weitere, siehe CHANGELOG.md`);
    return out.join("\n");
  };
  let n = items.length;
  while (n > 0 && render(n).length > max) n--;
  return render(n);
}

/**
 * @param {{ message: string, hash?: string }[]} commits neueste zuerst
 * @param {{ repo?: string, translations?: Record<string, string>, max?: number }} [options]
 */
export function buildNotes(commits, { repo = "", translations = {}, max = FDROID_MAX } = {}) {
  const list = commits.map((c) => parseCommit(c, translations)).filter((c) => !isRelease(c));
  const link = (c) => (c.hash ? ` ([${c.hash.slice(0, 7)}](${repo}/commit/${c.hash}))` : "");
  const line = (c, text) => `- ${c.breaking ? "**Breaking:** " : ""}${text}${link(c)}`;
  const block = (title, lines) => (lines.length ? `### ${title}\n\n${lines.join("\n")}` : "");
  return {
    de: fdroid(list, "de", max),
    en: fdroid(list, "en", max),
    /** Alle Commits auf Englisch, für CHANGELOG.md und GitHub */
    full: [
      ...SECTIONS.map((s) => block(s.en, list.filter((c) => sectionOf(c) === s).map((c) => line(c, label(c, c.en))))),
      block("Internal", list.filter((c) => !sectionOf(c)).map((c) => line(c, c.mark + c.en))),
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}
