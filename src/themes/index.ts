/**
 * Designs der App.
 *
 * Design des Hubs: Datei nach src/themes/hub/themes/ kopieren, fertig (src/themes/hub/README.md).
 * Eigenes Design: CSS-Datei wie 40c3-light.css anlegen, hier importieren und in OWN eintragen.
 */
// Reihenfolge zählt: Ein Hub-Design ersetzt die Farben eines gleichnamigen eigenen, hub.css ergänzt zuletzt
import "./base.css";
import "./components.css";
import "./40c3-light.css";
import { hubDesigns } from "virtual:hub-designs";
import "./hub.css";
import { nativeAvailable, nativeCall } from "$lib/native/bridge";
import { getEvent } from "$lib/config/events";

export interface ThemeInfo {
  id: string;
  label: string;
  scheme: "dark" | "light";
}

const OWN: ThemeInfo[] = [{ id: "40c3-light", label: "40C3 hell", scheme: "light" }];

/** Schönere Namen als der Dateiname */
const LABELS: Record<string, string> = {
  "40c3-proportional": "40C3 (Proportionalschrift)",
  "hub-dark": "Hub dunkel",
  "hub-light": "Hub hell",
  "hub-high-contrast": "Hub hoher Kontrast",
};

/** Veranstaltungen (neueste zuerst), dann die allgemeinen Designs des Hubs */
export const THEMES: ThemeInfo[] = [...OWN.filter((o) => !hubDesigns.some((h) => h.id === o.id)), ...hubDesigns.map((h) => ({ ...h, label: LABELS[h.id] ?? h.label }))].sort((a, b) => {
  const general = (t: ThemeInfo) => t.id.startsWith("hub-");
  const event = (t: ThemeInfo) => t.id.split("-")[0];
  if (general(a) !== general(b)) return general(a) ? 1 : -1;
  if (event(a) === event(b)) return a.id.length - b.id.length;
  return general(a) ? 0 : event(b).localeCompare(event(a), "en", { numeric: true });
});

const known = (id: string) => THEMES.some((t) => t.id === id);

/** Von den Designs einer Veranstaltung gilt das, das ihr Hub benutzt. Gemerkt, damit der Start nicht umspringt. */
const HUB_THEME_KEY = "hub-companion-hub-theme:";
const stored = (eventId: string) => {
  try {
    return localStorage.getItem(HUB_THEME_KEY + eventId) ?? "";
  } catch {
    return "";
  }
};
export function rememberHubTheme(eventId: string, theme: string): void {
  if (!known(theme) || !theme.startsWith(eventId) || stored(eventId) === theme) return;
  try {
    localStorage.setItem(HUB_THEME_KEY + eventId, theme);
  } catch {
    /* ohne Speicher bleibt es beim eingebauten */
  }
}

/** Übersetzt die Einstellung ("event", "auto" oder eine ID) in eine konkrete Theme-ID. */
export function resolveTheme(setting: string, eventId: string): string {
  if (setting === "event") {
    const { id, defaultTheme } = getEvent(eventId);
    const used = stored(id);
    if (known(used)) return used;
    // Neue Veranstaltung ohne eigenes Design: gibt es inzwischen eines mit ihrem Namen, gilt das
    if (known(id) && (defaultTheme === "hub-dark" || !known(defaultTheme))) return id;
    return known(defaultTheme) ? defaultTheme : "hub-dark";
  }
  if (setting === "auto") {
    return matchMedia("(prefers-color-scheme: light)").matches ? "hub-light" : "hub-dark";
  }
  return known(setting) ? setting : "hub-dark";
}

export function applyTheme(id: string): void {
  document.documentElement.dataset.theme = id;
  const info = THEMES.find((t) => t.id === id);
  const scheme = info?.scheme ?? "dark";
  document.documentElement.style.colorScheme = scheme;
  // Uhrzeit und Akku oben lesbar halten, auch wenn das System hell und die App dunkel ist
  if (nativeAvailable()) nativeCall("bars", { light: scheme === "light" }).catch(() => {});
}
