/**
 * Minimal-Übersetzung ohne Bibliothek.
 *
 * Texte werden direkt dort definiert, wo sie gebraucht werden (z. B. im Modul):
 *   t({ de: "Hallo", en: "Hello" })
 * So bringt jedes Modul seine Texte selbst mit.
 */
import { settings } from "./settings.svelte";

export type Lang = "de" | "en";
export type Text = string | { de: string; en: string };

export function t(text: Text, lang: Lang = settings.lang): string {
  if (typeof text === "string") return text;
  return text[lang] ?? text.en ?? text.de;
}

/** Wählt aus einem Hub-Übersetzungsobjekt ({preferred, de, en}) die passende Sprache. */
export function pickTranslated(
  value: { preferred?: string; de?: string; en?: string } | null | undefined,
  lang: Lang = settings.lang,
): string {
  if (!value) return "";
  return value[lang] || value.preferred || value.en || value.de || "";
}
