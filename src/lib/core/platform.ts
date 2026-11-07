/** Kleine Helfer, um herauszufinden, wo die App gerade läuft. */

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export type Platform = "android" | "ios" | "linux" | "windows" | "macos" | "web";

let cached: Platform | null = null;

export async function platform(): Promise<Platform> {
  if (cached) return cached;
  if (!isTauri()) return (cached = "web");
  try {
    const os = await import("@tauri-apps/plugin-os");
    const p = os.platform();
    cached = (["android", "ios", "linux", "windows", "macos"].includes(p) ? p : "linux") as Platform;
  } catch {
    cached = "web";
  }
  return cached;
}

/**
 * Schriftgrößen-Faktor des Betriebssystems (Android: Einstellungen → Anzeige → Schriftgröße).
 * Kommt aus der Bridge in MainActivity.kt; sonst 1.
 */
export function systemFontScale(): number {
  try {
    const bridge = (window as unknown as { HubCompanionSystem?: { fontScale(): number } }).HubCompanionSystem;
    const v = bridge?.fontScale();
    return typeof v === "number" && v > 0.5 && v < 4 ? v : 1;
  } catch {
    return 1;
  }
}

export async function isMobile(): Promise<boolean> {
  const p = await platform();
  return p === "android" || p === "ios";
}
