/**
 * Links öffnen.
 *
 * Alles geht in den Browser-Tab des Systems (Android: Custom Tab des Standardbrowsers), auch
 * Seiten des Hubs. Einzige Ausnahme ist die Einrichtung: Nur in der eigenen Webansicht kann die
 * App den neuen Token übernehmen (hub_page.js). Vor fremden Seiten fragt die App nach (leaving.svelte.ts).
 */
import { isTauri } from "$lib/core/platform";
import { nativeAvailable, nativeCall } from "$lib/native/bridge";
import { isC3navUrl } from "./c3nav";
import { leaving, needsWarning } from "./leaving.svelte";

/**
 * Token-Seite des Hubs für die Einrichtung. Technisch navigiert die App-Webansicht selbst dorthin;
 * die Rust-Seite (src-tauri/src/lib.rs) blendet dort einen Knopf „App“ zurück ein.
 */
export function openSetup(url: string): void {
  if (!isTauri()) return void window.open(url, "_blank", "noopener");
  // Aktuelle App-Route merken, damit der Knopf „App“ dort wieder landet
  try {
    sessionStorage.setItem("hub-companion-return", location.hash);
  } catch {
    /* egal */
  }
  window.location.href = url;
}

export async function openExternal(url: string): Promise<void> {
  if (!url) return;
  if (needsWarning(url)) leaving.url = url;
  else await openNow(url);
}

/** Ohne Rückfrage – nur für LeaveDialog.svelte, sonst openExternal() */
export async function openNow(url: string): Promise<void> {
  // Karte: gleich in der c3nav-App, falls sie installiert ist (sonst fragt Android bzw. nimmt den Browser)
  if (nativeAvailable() && isC3navUrl(url) && (await nativeCall<boolean>("openC3nav", { url }).catch(() => false))) return;
  if (isTauri()) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    // mailto:, tel: usw. gehen an die zuständige App
    await (/^https?:/i.test(url) ? openUrl(url, "inAppBrowser") : openUrl(url));
  } else {
    window.open(url, "_blank", "noopener");
  }
}
