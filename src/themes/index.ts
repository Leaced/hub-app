/**
 * Theme-Registry.
 *
 * Neues Design:
 *   1. CSS-Datei in src/themes/ anlegen: [data-theme="meine-id"] { --c-bg: …; }
 *   2. Hier importieren und in THEMES eintragen.
 */
import { nativeAvailable, nativeCall } from "$lib/native/bridge";
import "./base.css";
import "./hub.css";
import "./39c3.css";
import "./40c3.css";
import { getEvent } from "$lib/config/events";

export interface ThemeInfo {
  id: string;
  label: string;
  scheme: "dark" | "light";
}

export const THEMES: ThemeInfo[] = [
  { id: "hub-dark", label: "Hub dunkel", scheme: "dark" },
  { id: "hub-light", label: "Hub hell", scheme: "light" },
  { id: "hub-high-contrast", label: "Hub hoher Kontrast", scheme: "dark" },
  { id: "39c3", label: "39C3 Power Cycles", scheme: "dark" },
  { id: "40c3", label: "40C3 Model Citizens", scheme: "dark" },
  { id: "40c3-proportional", label: "40C3 (Proportionalschrift)", scheme: "dark" },
  { id: "40c3-light", label: "40C3 Model Citizens hell", scheme: "light" },
];

/** Übersetzt die Einstellung ("event", "auto" oder eine ID) in eine konkrete Theme-ID. */
export function resolveTheme(setting: string, eventId: string): string {
  if (setting === "event") return getEvent(eventId).defaultTheme;
  if (setting === "auto") {
    return matchMedia("(prefers-color-scheme: light)").matches ? "hub-light" : "hub-dark";
  }
  return THEMES.some((t) => t.id === setting) ? setting : "hub-dark";
}

export function applyTheme(id: string): void {
  document.documentElement.dataset.theme = id;
  const info = THEMES.find((t) => t.id === id);
  const scheme = info?.scheme ?? "dark";
  document.documentElement.style.colorScheme = scheme;
  // Uhrzeit und Akku oben lesbar halten, auch wenn das System hell und die App dunkel ist
  if (nativeAvailable()) nativeCall("bars", { light: scheme === "light" }).catch(() => {});
}
