/**
 * An- und Abmelden: Token der gewählten Veranstaltung setzen oder entfernen und alles
 * nachziehen, was vom Konto abhängt (Zwischenspeicher, Favoriten, Benachrichtigungen).
 */
import { clearCache, revokeToken } from "$lib/api/hub";
import { ApiError } from "$lib/api/client";
import { getEvent } from "$lib/config/events";
import { forgetHubFavorites } from "$lib/hub/favorites.svelte";
import { forgetLists } from "$lib/hub/lists";
import { applyNotificationSettings } from "$lib/notify/manager";
import { resetFavorites } from "$lib/schedule/sync.svelte";
import { checkAccess } from "./access.svelte";
import { currentToken, setToken, settings } from "./settings.svelte";

/** Berechtigungen, die die App braucht (Hub: core/scopes.py) */
export const NEEDED_SCOPES = ["profile", "read_private", "interact", "read_favorites", "write_favorites", "messages"];

/** Kennzeichen für die Token-Seite des Hubs: dort füllt hub_page.js das Formular aus (mit App-Sprache). */
export const setupMark = (lang: "de" | "en") => `#hub-companion-setup-${lang}`;

export async function storeToken(token: string): Promise<void> {
  const id = getEvent(settings.eventId).id;
  await setToken(id, token.trim());
  clearCache();
  void resetFavorites(id);
  // Vorher wegräumen, damit die nächste Seite nichts vom alten Konto zeigt
  await Promise.all([forgetLists(id), forgetHubFavorites(id)]);
  void applyNotificationSettings();
  void checkAccess(true);
}

/**
 * Abmelden: Token im Hub ungültig machen, dann aus der App entfernen. false = der Hub hat ihn
 * nicht widerrufen (nicht erreichbar oder ältere Version); dann bleibt man angemeldet und
 * entscheidet selbst.
 */
export async function signOut(): Promise<boolean> {
  try {
    await revokeToken(currentToken());
  } catch (e) {
    // 401: Der Token gilt ohnehin nicht mehr
    if (!(e instanceof ApiError && e.status === 401)) return false;
  }
  await storeToken("");
  return true;
}
