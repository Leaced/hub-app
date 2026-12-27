/**
 * Links öffnen.
 *
 * Alles geht in den Browser-Tab des Systems (Android: Custom Tab des Standardbrowsers), auch
 * Seiten des Hubs. Vor fremden Seiten fragt die App nach (leaving.svelte.ts).
 */
import { isTauri } from "$lib/core/platform";
import { nativeAvailable, nativeCall } from "$lib/native/bridge";
import { isC3navUrl } from "./c3nav";
import { leaving, needsWarning } from "./leaving.svelte";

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
