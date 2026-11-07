/**
 * QR-Scanner. Nur auf Android/iOS verfügbar (Tauri-Plugin barcode-scanner).
 * Auf dem Desktop gibt scanQr() null zurück – dort fügt man den Link ein.
 */
import { isMobile } from "$lib/core/platform";

export async function scannerAvailable(): Promise<boolean> {
  return isMobile();
}

export async function scanQr(): Promise<string | null> {
  if (!(await isMobile())) return null;
  const bs = await import("@tauri-apps/plugin-barcode-scanner");
  let perm = await bs.checkPermissions();
  if (perm !== "granted") perm = await bs.requestPermissions();
  if (perm !== "granted") throw new Error("Kamera-Berechtigung fehlt");
  const result = await bs.scan({ formats: [bs.Format.QRCode], windowed: false });
  return result?.content ?? null;
}
