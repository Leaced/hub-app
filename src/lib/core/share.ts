/**
 * Teilen an andere Apps. Android über die native Schnittstelle (die Webansicht kennt
 * navigator.share nicht), sonst der Browser, sonst in die Zwischenablage.
 */
import { nativeAvailable, nativeCall } from "$lib/native/bridge";

/** Gibt zurück, ob nur kopiert wurde – dann sollte die Oberfläche das sagen. */
export async function share(title: string, text: string): Promise<"shared" | "copied"> {
  if (nativeAvailable()) {
    await nativeCall("share", { title, text });
    return "shared";
  }
  if (navigator.share) {
    // Abbrechen im Teilen-Menü ist kein Fehler
    await navigator.share({ title, text }).catch(() => {});
    return "shared";
  }
  await navigator.clipboard.writeText(text);
  return "copied";
}
