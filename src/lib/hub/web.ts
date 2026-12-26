/**
 * Öffnet Hub-Seiten in der eingebauten Webansicht.
 *
 * Technisch navigiert die App-Webansicht selbst zur Hub-Seite. Die Rust-Seite
 * (src-tauri/src/lib.rs) lässt nur Hub-Domains zu, blendet dort einen
 * "Zurück zur App"-Knopf ein und öffnet alle anderen Links im System-Browser.
 * Die Anmeldung am Hub bleibt als Cookie erhalten.
 */
import { isHubWebHost } from "$lib/core/net";
import { isTauri } from "$lib/core/platform";
import { nativeAvailable, nativeCall } from "$lib/native/bridge";
import { isC3navUrl } from "./c3nav";

/** Darf in der eingebauten Webansicht laufen (wie navigation.rs: https, *.ccc.de, *.cccv.de)? */
export function isHubUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && isHubWebHost(u.hostname);
  } catch {
    return false;
  }
}

export function openHubPage(url: string): void {
  // Fremde Seiten (z. B. c3lt.de) direkt im System-Browser öffnen statt über die Webansicht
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
    await openUrl(url);
  } else {
    window.open(url, "_blank", "noopener");
  }
}
