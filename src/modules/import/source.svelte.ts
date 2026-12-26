/**
 * Woher die Favoriten kommen: gewählte Datei oder „Teilen“ aus einer anderen App (Android,
 * SharedImport.kt). Der Inhalt ist fremd: Er wird nur gelesen und als Vorschau gezeigt.
 */
import { nativeAvailable, nativeCall } from "$lib/native/bridge";

/** Exporte mit allen Beschreibungen sind höchstens wenige MB groß */
const MAX_BYTES = 5 * 1024 * 1024;

class ImportSource {
  text = $state.raw<string | null>(null);
  /** Datei zu groß oder nicht lesbar */
  failed = $state(false);
}
export const source = new ImportSource();

export function clearSource(): void {
  source.text = null;
  source.failed = false;
}

export async function readFile(file: File): Promise<void> {
  clearSource();
  try {
    if (file.size > MAX_BYTES) throw new Error("zu groß");
    source.text = await file.text();
  } catch {
    source.failed = true;
  }
}

/** Geteilten Inhalt abholen, falls einer wartet (einmalig). */
export async function takeShared(): Promise<void> {
  if (!nativeAvailable()) return;
  const text = await nativeCall<string>("takeImport").catch(() => "");
  if (!text) return;
  clearSource();
  source.text = text;
}
