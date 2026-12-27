/**
 * Fehlermeldungen für die Oberfläche: verständlich und ohne Adressen. Rohe Texte wie „error sending
 * request for url (https://…)“ helfen niemandem und sprengen auf dem Handy die Breite.
 */
import { ApiError } from "$lib/api/client";
import { t } from "./i18n";
import { TimeoutError } from "./net";

/** Kam keine Antwort (kein Netz, Zeitüberschreitung, Server weg)? */
export function isNetworkError(e: unknown): boolean {
  if (e instanceof ApiError) return false;
  if (e instanceof TimeoutError) return true;
  // HTTP-Plugin (reqwest, wirft auch reine Texte), Chrome/WebView, WebKit
  return /error sending request|error decoding response|failed to fetch|load failed|networkerror|network request failed|connection|dns|timed? ?out/i.test(e instanceof Error ? e.message : String(e));
}

/** Hat der Server vor dem Hub abgewunken (zu viele Verbindungen, Hub nicht bereit)? */
export const isBusy = (e: unknown): boolean => e instanceof ApiError && [429, 502, 503, 504].includes(e.status) && !e.errors.length;

export function errorText(e: unknown): string {
  if (isNetworkError(e)) return t({ de: "Keine Verbindung.", en: "No connection." });
  if (isBusy(e)) return t({ de: "Der Hub ist gerade überlastet. Versuch es gleich noch einmal.", en: "The Hub is overloaded right now. Try again in a moment." });
  const raw = e instanceof Error ? e.message : String(e);
  const text = raw
    .replace(/\s*(for url)?\s*\(?https?:\/\/[^\s)]+\)?/gi, "")
    .trim()
    .slice(0, 300);
  return text || t({ de: "Unbekannter Fehler", en: "Unknown error" });
}
