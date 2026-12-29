/**
 * Design des Hubs → Variablen der App (base.css). Läuft beim Bauen (vite.hub-designs.ts).
 *
 * Eingabe ist das CSS eines Hub-Designs: entweder aus dessen SCSS übersetzt oder die fertige Datei,
 * wie der Hub sie ausliefert (static/plainui/themes/<id>.css). Beide enthalten dieselben Regeln.
 * Gelesen werden die Variablen von Bootstrap (--bs-*) und einige Regeln des Hubs. Reicht ein
 * Kontrast nicht (WCAG AA, 4,5:1), wird die Farbe so weit wie nötig aufgehellt oder abgedunkelt.
 */
import postcss from "postcss";

export interface HubDesign {
  scheme: "dark" | "light";
  /** Variablen aus base.css, z. B. "--c-bg" */
  tokens: Record<string, string>;
  /** @font-face-Regeln, unverändert */
  fonts: string[];
}

/** r, g, b (0–255) und Deckkraft (0–1) */
type Color = [number, number, number, number];

const WHITE: Color = [255, 255, 255, 1];
const BLACK: Color = [0, 0, 0, 1];
/** WCAG AA (4,5) mit etwas Luft fürs Runden */
const MIN_CONTRAST = 4.55;

export function parseColor(value: string | undefined): Color | null {
  const v = value?.trim().toLowerCase() ?? "";
  if (v === "white") return WHITE;
  if (v === "black") return BLACK;
  const hex = v.match(/^#([0-9a-f]{3,8})$/)?.[1];
  if (hex && hex.length !== 5 && hex.length !== 7) {
    const full = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex;
    const at = (i: number) => parseInt(full.slice(i, i + 2), 16);
    return [at(0), at(2), at(4), full.length === 8 ? at(6) / 255 : 1];
  }
  const hsl = v.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+)(%?))?\s*\)$/);
  if (hsl) {
    const [h, s, l] = [+hsl[1], +hsl[2] / 100, +hsl[3] / 100];
    const at = (n: number) => 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min((n + h / 30) % 12 - 3, 9 - ((n + h / 30) % 12), 1)));
    return [at(0), at(8), at(4), hsl[4] === undefined ? 1 : +hsl[4] / (hsl[5] ? 100 : 1)];
  }
  const parts = v.match(/^rgba?\(([^)]+)\)$/)?.[1].split(/[\s,/]+/).filter(Boolean);
  if (!parts || parts.length < 3) return null;
  const num = (s: string, max: number) => (s.endsWith("%") ? (parseFloat(s) / 100) * max : parseFloat(s));
  const c: Color = [num(parts[0], 255), num(parts[1], 255), num(parts[2], 255), parts[3] === undefined ? 1 : num(parts[3], 1)];
  return c.every(Number.isFinite) ? c : null;
}

const toCss = ([r, g, b, a]: Color) =>
  a < 1 ? `rgba(${[r, g, b].map(Math.round).join(", ")}, ${+a.toFixed(3)})` : "#" + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");

/** a zu b hin verschoben (0 = a, 1 = b) */
const mix = (a: Color, b: Color, t: number): Color => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t).concat(1) as Color;
/** Was man sieht, wenn die Farbe auf diesem Grund liegt */
const over = (c: Color, bg: Color): Color => mix(bg, c, c[3]);

function luminance(c: Color): number {
  const [r, g, b] = c.slice(0, 3).map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(fg: Color, bg: Color): number {
  const [hi, lo] = [luminance(over(fg, bg)), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

/** Farbe, die auf allen Gründen lesbar ist: unverändert oder zu Weiß bzw. Schwarz hin verschoben */
function readable(c: Color, on: Color[], toward: Color): Color {
  let out = c;
  for (let t = 0; t <= 1 && on.some((bg) => contrast(out, bg) < MIN_CONTRAST); t += 0.02) out = mix(over(c, on[0]), toward, t);
  return out;
}

/** Schrift auf einer Farbfläche: die erste lesbare, sonst die mit dem besten Kontrast */
function textOn(bg: Color, choices: Color[]): Color {
  return choices.find((c) => contrast(c, bg) >= 4.5) ?? choices.reduce((a, b) => (contrast(b, bg) > contrast(a, bg) ? b : a));
}

/** Regeln außerhalb von @media: Selektor → Eigenschaft → letzter Wert */
function readRules(css: string) {
  const rules = new Map<string, Map<string, string>>();
  const fonts: string[] = [];
  const root = postcss.parse(css);
  root.each((node) => {
    if (node.type === "atrule" && node.name === "font-face") fonts.push(node.toString());
    if (node.type !== "rule") return;
    for (const raw of node.selectors) {
      const selector = raw.replace(/["']/g, "").replace(/\s*>\s*/g, " > ").trim();
      const props = rules.get(selector) ?? new Map<string, string>();
      node.each((d) => void (d.type === "decl" && props.set(d.prop, d.value)));
      rules.set(selector, props);
    }
  });
  return { rules, fonts };
}

/** Farbe aus „1px solid #abc“; null ohne Rahmen */
const borderColor = (border: string | undefined): Color | null => parseColor(border?.replace(/^\S+\s+\S+\s+/, ""));

const SYSTEM_FONTS = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Liberation Sans", Arial, sans-serif';
/** Eigene Schrift des Designs mit Ersatz dahinter; leer, wenn es bei den Schriften des Systems bleibt */
function ownFont(family: string | undefined, fallback: string): string {
  const f = family?.trim() ?? "";
  if (!f || /^(system-ui|sfmono-regular|-apple-system|inherit|var\()/i.test(f)) return "";
  return /\b(system-ui|(sans-)?serif|monospace)$/.test(f) ? f : `${f}, ${fallback}`;
}

export function convertHubDesign(css: string): HubDesign {
  const { rules, fonts } = readRules(css);
  const root = rules.get(":root");
  const darkVars = rules.get("[data-bs-theme=dark]");
  const base = parseColor((darkVars ?? root)?.get("--bs-body-bg"));
  if (!root || !base) throw new Error("kein Design des Hubs: --bs-body-bg fehlt");

  // Wie im Hub (theme_luminosity): dunkle Designs benutzen die dunklen Werte von Bootstrap
  const scheme = luminance(base) < 0.18 ? "dark" : "light";
  const vars = new Map([...root, ...(scheme === "dark" ? (darkVars ?? []) : (rules.get("[data-bs-theme=light]") ?? []))]);
  const resolve = (v: string | undefined, depth = 0): string | undefined =>
    v === undefined || depth > 5 ? v : v.replace(/var\((--[\w-]+)(?:,\s*([^()]*))?\)/g, (_, name: string, other?: string) => resolve(vars.get(name), depth + 1) ?? other ?? "").trim();
  const bs = (name: string) => resolve(vars.get(`--bs-${name}`));
  const rule = (selector: string, prop: string) => resolve(rules.get(selector)?.get(prop));

  const bg = parseColor(bs("body-bg")) ?? base;
  const strong = scheme === "dark" ? WHITE : BLACK;
  const text = parseColor(bs("body-color")) ?? strong;
  const muted = resolve(vars.get("--hub-muted")) ?? bs("secondary-color");
  const surface = over(parseColor(rule(".hub-card", "background-color")) ?? parseColor(bs("secondary-bg")) ?? mix(bg, text, 0.08), bg);
  const tokens: Record<string, string> = {};
  const set = (name: string, c: Color | null) => void (c && (tokens[name] = toCss(c)));
  /** Farbe für Schrift und Symbole auf Grund und Karten */
  const ink = (c: Color | null) => c && readable(c, [bg, surface], strong);
  /** Akzentfarbe: nah am Original, lesbar auf dem Grund */
  const accent = (c: Color | null) => c && readable(c, [bg], strong);

  set("--c-bg", bg);
  set("--c-surface", surface);
  set("--c-surface-2", mix(surface, over(text, surface), 0.06));
  set("--c-text", text);
  set("--c-text-strong", parseColor(bs("emphasis-color")));
  set("--c-text-muted", ink(parseColor(muted)));
  // Karten ohne Rahmen (40C3): Die App braucht trotzdem eine Linie zwischen Einträgen
  set("--c-border", borderColor(rule(".hub-card", "border")) ?? mix(surface, over(text, surface), 0.12));
  set("--c-input-border", parseColor(bs("border-color")));
  for (const name of ["primary", "secondary"]) {
    const c = accent(parseColor(bs(name)));
    set(`--c-${name}`, c);
    if (c) set(`--c-on-${name}`, textOn(c, [WHITE, over(text, bg), bg, BLACK]));
  }
  set("--c-link", ink(parseColor(bs("link-color"))));
  const [success, warning, danger] = ["success", "warning", "danger"].map((n) => ink(parseColor(bs(n))));
  set("--c-success", success);
  if (success) set("--c-on-success", textOn(success, [WHITE, bg, BLACK]));
  set("--c-warning", warning);
  set("--c-danger", danger);
  set("--c-added", success);
  set("--c-changed", warning);
  set("--c-removed", danger);

  set("--c-heading-1", ink(parseColor(rule(".hub-head-main", "color") ?? rule(".hub-head-page", "color"))));
  set("--c-heading-2", ink(parseColor(rule(".hub-section-title", "color"))));

  const menu = over(parseColor(rule(".hub-main-navbar", "background-color")) ?? bg, bg);
  const onMenu = (c: Color | null) => c && readable(c, [menu], strong);
  set("--c-menu", menu);
  set("--c-category", onMenu(parseColor(rule(".hub-main-navbar__category", "color"))));
  set("--c-menu-item", onMenu(parseColor(rule(".hub-main-navbar__item", "color"))));
  set("--c-menu-icon", onMenu(parseColor(rule(".hub-main-navbar__item > .bi", "color"))));
  set("--c-menu-tile", onMenu(parseColor(rule(".hub-top-nav__button", "color"))));
  const menuCase = rule(".hub-main-navbar__category", "text-transform");
  if (menuCase) tokens["--menu-category-case"] = menuCase;

  for (const selector of [".hub-tag--secondary", ".hub-tag"]) {
    const tag = parseColor(rule(selector, "--hub-tag-bg"));
    const tagBg = tag && over(tag, surface);
    // Die App schreibt Marken in der Textfarbe
    if (!tagBg || contrast(text, tagBg) < MIN_CONTRAST) continue;
    set("--c-tag", tagBg);
    set("--c-tag-border", borderColor(rule(selector, "--hub-tag-border")) ?? tagBg);
    break;
  }

  // Abschnitte und Überschriften in Texten, bei der 40C3 farbige Blöcke
  const block = (prop: string) => rule(".hub-section > .hub-section-title", prop) ?? rule(".hub-markdown h2", prop);
  const blockBg = parseColor(block("background-color"));
  const blockText = parseColor(block("color"));
  if (blockBg && blockText) {
    set("--c-headline-bg", blockBg);
    set("--c-headline", textOn(blockBg, [blockText, WHITE, BLACK]));
    tokens["--headline-padding"] = block("padding") ?? "0";
  }

  // Größen und Laufweite der Überschriften. .hub-head-main = Titel einer Detailseite, .hub-section-title = Abschnitt
  const put = (name: string, value: string | undefined) => void (value && value !== "inherit" && (tokens[name] = value));
  const mainTitle = (prop: string) => rule("h1.hub-head-main", prop) ?? rule(".hub-head-main", prop);
  put("--fs-h1", mainTitle("font-size"));
  put("--lh-h1", mainTitle("line-height"));
  put("--fs-headline", rule(".hub-section-title", "font")?.match(/[\d.]+rem/)?.[0]);
  put("--ls-headline", rule(".hub-section-title", "letter-spacing"));
  put("--ls-text-heading", rule(".hub-markdown h2", "letter-spacing"));
  for (const n of [1, 2, 3, 4, 5, 6]) put(`--fs-text-h${n}`, rule(`.hub-markdown h${n}`, "font-size"));
  // Die oberste Überschrift in Texten ist nie ein Block, hat bei der 40C3 aber eine eigene Farbe
  set("--c-text-h1", ink(parseColor(rule(".hub-markdown h1", "color"))));

  // Kopf der Vortragskarten: was läuft und was kommt
  const [nowBg, nowText, nextBg] = [
    parseColor(rule(".hub-event--now .hub-event__date", "background-color")),
    parseColor(rule(".hub-event--now .hub-event__date", "color")),
    parseColor(rule(".hub-event.hub-event--upcoming .hub-event__date", "background-color")),
  ];
  if (nowBg) {
    set("--c-event-now", nowBg);
    set("--c-on-event-now", textOn(nowBg, [nowText ?? text, WHITE, BLACK]));
  }
  if (nextBg) {
    set("--c-event-next", nextBg);
    set("--c-on-event-next", textOn(nextBg, [text, WHITE, BLACK]));
  }

  const radius = bs("border-radius");
  if (radius) tokens["--radius"] = radius;
  const cardRadius = rule(".hub-card", "border-radius");
  if (cardRadius) tokens["--radius-lg"] = cardRadius;
  const body = ownFont(bs("font-sans-serif"), SYSTEM_FONTS);
  if (body) tokens["--font-body"] = body;
  const mono = ownFont(bs("font-monospace"), "ui-monospace, monospace");
  if (mono) tokens["--font-mono"] = mono;
  // Eigene Schrift für Überschriften, z. B. 700 2.5rem "Kario"
  const head = rule(".hub-head-page", "font")?.match(/^(\d+|bold|normal)\s+[\d.]+[a-z%]+(?:\s*\/\s*\S+)?\s+(.+)$/);
  const heading = ownFont(head?.[2], tokens["--font-body"] ?? SYSTEM_FONTS);
  const plain = (s?: string) => s?.replace(/[\s"']/g, "");
  if (head && heading && plain(head[2]) !== plain(bs("font-sans-serif"))) {
    tokens["--font-heading"] = heading;
    tokens["--fw-heading"] = head[1];
  }
  if (scheme === "light") tokens["--shadow"] = "0 2px 8px rgba(0, 0, 0, 0.12)";
  return { scheme, tokens, fonts };
}

/** Name in der Auswahl: 41c3 → „41C3“, easterhegg-2027 → „Easterhegg 2027“ */
export const designLabel = (id: string): string =>
  id
    .split("-")
    .map((w) => (/^\d+c\d+$/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
