/** Suche, Filter und Länge der Liste – bleiben erhalten, wenn man aus einem Eintrag zurückkommt. */
import { emptyExchangeFilter, type ExchangeFilter } from "$lib/hub/exchange-filter";

export const view = $state<{
  slug: string;
  filter: ExchangeFilter;
  limit: number;
  limitFor: string;
  /** Filter für den nächsten Besuch schon gesetzt (Kategorie auf der Seite eines Eintrags angetippt) */
  preset: boolean;
}>({ slug: "", filter: emptyExchangeFilter(), limit: 0, limitFor: "", preset: false });

export function presetCategory(slug: string, category: string): void {
  Object.assign(view, { slug, filter: { ...emptyExchangeFilter(), categories: [category] }, preset: true });
}
