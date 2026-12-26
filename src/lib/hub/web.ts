/**
 * Links öffnen – auf einem von zwei Wegen:
 *
 *  - Hub-Seiten in der eingebauten Webansicht: Dort bleibt die Anmeldung am Hub erhalten und die
 *    Einrichtung kann den Token übergeben. Technisch navigiert die App-Webansicht selbst zur
 *    Hub-Seite; die Rust-Seite (src-tauri/src/lib.rs) lässt nur Hub-Seiten zu und blendet dort
 *    einen Knopf „App“ ein.
 *  - Alles andere im Browser-Tab des Systems (Android: Custom Tab des Standardbrowsers).
 */
import { isHubPage } from "$lib/core/net";
import { isTauri } from "$lib/core/platform";
import { nativeAvailable, nativeCall } from "$lib/native/bridge";
import { isC3navUrl } from "./c3nav";

function isHubUrl(url: string): boolean {
  try {
    return isHubPage(new URL(url));
  } catch {
    return false;
  }
}

/** Beliebigen Link öffnen: Hub-Seiten in der Webansicht, den Rest im Browser-Tab */
export function openHubPage(url: string): void {
  if (isTauri() && !isHubUrl(url)) {
    void openExternal(url);
    return;
  }
  // Aktuelle App-Route merken, damit "Zurück zur App" dort wieder landet.
  try {
    sessionStorage.setItem("hub-companion-return", location.hash);
  } catch {
    /* egal */
  }
  if (isTauri()) {
    window.location.href = url;
  } else {
    // Im Browser (Entwicklung) in neuem Tab öffnen.
    window.open(url, "_blank", "noopener");
  }
}

export async function openExternal(url: string): Promise<void> {
  // Karte: gleich in der c3nav-App, falls sie installiert ist (sonst fragt Android bzw. nimmt den Browser)
  if (nativeAvailable() && isC3navUrl(url) && (await nativeCall<boolean>("openC3nav", { url }).catch(() => false))) return;
  if (isTauri()) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    // Browser-Tab über der App; mailto:, tel: usw. gehen an die zuständige App
    await (/^https?:/i.test(url) ? openUrl(url, "inAppBrowser") : openUrl(url));
  } else {
    window.open(url, "_blank", "noopener");
  }
}
