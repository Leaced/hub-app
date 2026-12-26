/** Namen und Kürzel von Sprachen, auch Gebärdensprachen (der Hub nennt sie als BCP-47-Kürzel wie „gsg“). */
import { pickTranslated, t, type Text } from "$lib/core/i18n";
import { settings } from "$lib/core/settings.svelte";
import { hubMeta } from "./meta.svelte";

/** Gängige Abkürzungen; Namen nur als Rückfall, falls /languages/ nicht geladen ist */
const SIGN: Record<string, { short: string; name: Text }> = {
  gsg: { short: "DGS", name: { de: "Deutsche Gebärdensprache", en: "German Sign Language" } },
  asq: { short: "ÖGS", name: { de: "Österreichische Gebärdensprache", en: "Austrian Sign Language" } },
  sgg: { short: "DSGS", name: { de: "Deutschschweizer Gebärdensprache", en: "Swiss-German Sign Language" } },
  ase: { short: "ASL", name: { de: "Amerikanische Gebärdensprache", en: "American Sign Language" } },
  bfi: { short: "BSL", name: { de: "Britische Gebärdensprache", en: "British Sign Language" } },
  fsl: { short: "LSF", name: { de: "Französische Gebärdensprache", en: "French Sign Language" } },
  ils: { short: "IS", name: { de: "International Sign", en: "International Sign" } },
};

/** Für enge Stellen: „de“ → „DE“, „gsg“ → „DGS“ */
export const languageCode = (tag: string): string => SIGN[tag.toLowerCase()]?.short ?? tag.toUpperCase();

export function languageName(tag: string): string {
  const key = tag.toLowerCase();
  const fromHub = pickTranslated(hubMeta.languages.find((l) => l?.tag?.toLowerCase() === key)?.name);
  if (fromHub) return fromHub;
  if (SIGN[key]) return t(SIGN[key].name);
  try {
    return new Intl.DisplayNames([settings.lang], { type: "language" }).of(tag) ?? tag;
  } catch {
    return tag; // kein gültiges Kürzel
  }
}

/** „de, en“ → „DE, EN“ */
export const languageCodes = (tags: string): string => splitLanguages(tags).map(languageCode).join(", ");
/** „de, en“ → „Deutsch, Englisch“ */
export const languageNames = (tags: string): string => splitLanguages(tags).map(languageName).join(", ");

export const splitLanguages = (tags: string): string[] => tags.toLowerCase().split(/[\s,;/]+/).filter(Boolean);
