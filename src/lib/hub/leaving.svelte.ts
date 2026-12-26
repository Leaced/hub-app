/**
 * Warnung vor fremden Seiten, wie die Zwischenseite des Hubs (plainui/views/dereferrer.py):
 * Man sieht die ganze Adresse und entscheidet, einmal oder für diese Domain immer. Ohne Warnung
 * öffnen Hub, *.ccc.de und c3nav; erlaubte Domains stehen in den Einstellungen.
 */
import { allowedHubHosts } from "$lib/config/events";
import { isCccHost } from "$lib/core/net";
import { settings, updateSettings } from "$lib/core/settings.svelte";
import { isC3navUrl } from "./c3nav";

/** Adresse, nach der gerade gefragt wird (LeaveDialog.svelte), "" = keine */
export const leaving = $state<{ url: string }>({ url: "" });

/** Wie im Hub zählt Schema und Host: „https://example.org“ */
export function siteOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

/** Muss vor dieser Adresse gewarnt werden? (rein, testbar) */
export function isForeign(url: string, hubHosts: string[], allowed: string[]): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return true;
  }
  if (u.protocol === "mailto:" || u.protocol === "tel:") return false;
  if (allowed.includes(u.origin) && u.origin !== "null") return false;
  if (u.protocol !== "https:") return true;
  return !(hubHosts.includes(u.host) || isCccHost(u.hostname) || isC3navUrl(url));
}

export const needsWarning = (url: string): boolean => isForeign(url, allowedHubHosts(), settings.allowedSites);

export async function allowSite(url: string): Promise<void> {
  const site = siteOf(url);
  if (/^https?:/.test(site) && !settings.allowedSites.includes(site)) await updateSettings({ allowedSites: [...settings.allowedSites, site] });
}
export const forgetSite = (site: string) => updateSettings({ allowedSites: settings.allowedSites.filter((s) => s !== site) });
