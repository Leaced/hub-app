/** API-Token des Hubs: benötigte Berechtigungen und das Lesen aus eingefügtem Text. */
import type { Text } from "./i18n";

/** Berechtigungen, die die App braucht (Hub: core/scopes.py) */
export const NEEDED_SCOPES = ["profile", "read_private", "interact", "read_favorites", "write_favorites", "messages"];

/**
 * Was davon im Hub nicht vorausgewählt ist (PERSONAL_TOKEN_INITIAL_SCOPES), in der Reihenfolge und
 * mit den Worten der Token-Seite.
 */
export const EXTRA_SCOPES: { scope: string; label: Text }[] = [
  { scope: "interact", label: { de: "In deinem Namen mit dem Hub interagieren", en: "Interact with the Hub on your behalf" } },
  { scope: "messages", label: { de: "Deine Nachrichten einsehen und in deinem Namen Nachrichten versenden", en: "View your messages and send messages on your behalf" } },
  { scope: "write_favorites", label: { de: "Elemente für dich favorisieren und entfernen", en: "Add and remove your favorite items" } },
];

export const missingScopes = (scopes: string[] | null | undefined): string[] => (Array.isArray(scopes) ? NEEDED_SCOPES.filter((s) => !scopes.includes(s)) : []);

/** Token aus dem Eingefügten: Auf dem Handy erwischt man beim Kopieren leicht die ganze Meldung des Hubs. */
export function extractToken(text: string): string {
  return text.match(/c3hub_[A-Za-z0-9]+/)?.[0] ?? text.trim();
}
