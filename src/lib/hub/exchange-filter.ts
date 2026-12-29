/**
 * Filter einer Tauschbörse (rein, testbar). Mehrere Werte je Gruppe = „einer davon“, Gruppen = „und“.
 * Die Zahlen rechnen wie im Hub (plainui/views/exchanges.py): Eine Gruppe zählt, was die anderen Filter
 * übrig lassen – die Zahl an einer Kategorie ist also, was ihre Auswahl dazu bringt.
 */
import type { ExchangeEntry } from "./exchanges";

export interface ExchangeFilter {
  query: string;
  types: string[];
  categories: string[];
}

export const emptyExchangeFilter = (): ExchangeFilter => ({ query: "", types: [], categories: [] });

/** Text eines Eintrags ohne Auszeichnung, für Vorschau und Suche. e.html ist schon bereinigt. */
const bodies = new WeakMap<ExchangeEntry, string>();
export function entryText(e: ExchangeEntry): string {
  let text = bodies.get(e);
  if (text === undefined) {
    // Leerzeichen vor Absätzen, sonst kleben die Wörter aneinander
    const doc = new DOMParser().parseFromString(e.html.replace(/<(?=\/?(p|br|li|h\d|div)\b)/g, " <"), "text/html");
    text = doc.body.textContent?.replace(/\s+/g, " ").trim() ?? "";
    bodies.set(e, text);
  }
  return text;
}

const haystacks = new WeakMap<ExchangeEntry, string>();
function textOf(e: ExchangeEntry): string {
  let text = haystacks.get(e);
  if (text === undefined) {
    text = `${e.title} ${e.type} ${e.category} ${e.owner.name} ${entryText(e)}`.toLowerCase();
    haystacks.set(e, text);
  }
  return text;
}

export interface Facet {
  name: string;
  count: number;
}

export function filterEntries(entries: ExchangeEntry[], f: ExchangeFilter): { shown: ExchangeEntry[]; types: Facet[]; categories: Facet[] } {
  const words = f.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown: ExchangeEntry[] = [];
  // Alle bekannten Werte, damit nichts aus der Auswahl verschwindet, nur weil es gerade 0 Treffer hat
  const types = new Map<string, number>();
  const categories = new Map<string, number>();
  for (const e of entries) {
    types.set(e.type, types.get(e.type) ?? 0);
    categories.set(e.category, categories.get(e.category) ?? 0);
    if (words.length && !words.every((w) => textOf(e).includes(w))) continue;
    const type = !f.types.length || f.types.includes(e.type);
    const category = !f.categories.length || f.categories.includes(e.category);
    if (category) types.set(e.type, types.get(e.type)! + 1);
    if (type) categories.set(e.category, categories.get(e.category)! + 1);
    if (type && category) shown.push(e);
  }
  const list = (m: Map<string, number>): Facet[] =>
    [...m]
      .filter(([name]) => name)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return { shown, types: list(types), categories: list(categories) };
}

/** Beliebte Kategorien wie im Hub (QUICK_CATEGORY_COUNT), ausgewählte immer dabei */
export const POPULAR = 6;
export function popularCategories(all: Facet[], selected: string[]): Facet[] {
  const top = all.filter((c) => c.count > 0).slice(0, POPULAR);
  return [...all.filter((c) => selected.includes(c.name) && !top.includes(c)), ...top];
}

export const toggled = <T>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
