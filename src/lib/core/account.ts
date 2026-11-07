/**
 * An- und Abmelden: Token der gewählten Veranstaltung setzen oder entfernen und alles
 * nachziehen, was vom Konto abhängt (Zwischenspeicher, Favoriten, Benachrichtigungen).
 */
import { clearCache } from "$lib/api/hub";
import { getEvent } from "$lib/config/events";
import { applyNotificationSettings } from "$lib/notify/manager";
import { resetFavorites } from "$lib/schedule/sync.svelte";
import { setToken, settings } from "./settings.svelte";

/** Berechtigungen, die die App braucht (Hub: core/scopes.py) */
export const NEEDED_SCOPES = ["profile", "read_private", "interact", "read_favorites", "write_favorites", "messages"];

/** Kennzeichen für die Token-Seite des Hubs: dort füllt hub_page.js das Formular aus (mit App-Sprache). */
export const setupMark = (lang: "de" | "en") => `#hub-companion-setup-${lang}`;

export async function storeToken(token: string): Promise<void> {
  const id = getEvent(settings.eventId).id;
  await setToken(id, token.trim());
  clearCache();
  void resetFavorites(id);
  void applyNotificationSettings();
}

export const logout = () => storeToken("");
