/**
 * QR-Scanner ohne Google-Dienste: Kamera über getUserMedia in der Webansicht,
 * Erkennung mit jsQR (Apache-2.0, reines JS). Funktioniert damit auch auf Geräten
 * ohne Google Play Services und ist F-Droid-tauglich.
 *
 * Android: Die Kamera-Berechtigung fragt die Webansicht (wry) selbst an; im Manifest
 * muss android.permission.CAMERA stehen (wird in der CI ergänzt).
 * Linux (WebKitGTK): Kamera in der Webansicht meist nicht verfügbar → Link einfügen.
 */
import { platform } from "$lib/core/platform";

export async function scannerAvailable(): Promise<boolean> {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  const p = await platform();
  return p !== "linux";
}

type JsQR = typeof import("jsqr").default;
let jsQR: JsQR | null = null;

export async function loadDecoder(): Promise<JsQR> {
  if (!jsQR) jsQR = (await import("jsqr")).default;
  return jsQR;
}

export async function openCamera(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
  });
}

export function stopStream(stream: MediaStream | null): void {
  stream?.getTracks().forEach((t) => t.stop());
}
