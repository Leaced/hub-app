/**
 * Modul-System.
 *
 * Jede Seite der App ist ein Modul. Es gibt zwei Arten:
 *
 * 1. Native Module – eigene Svelte-Komponente, Daten z. B. aus der Hub-API.
 * 2. Web-Module – öffnen eine Seite des Hubs in der eingebauten Webansicht.
 *    Dafür reicht ein Einzeiler mit webModule(), siehe src/modules/index.ts.
 *
 * Neue Seite = neues Modul anlegen und in src/modules/index.ts eintragen.
 * Das Seitenmenü baut sich automatisch aus `section` und `order` auf.
 */
import type { Component } from "svelte";
import type { EventConfig } from "$lib/config/events";
import type { Platform } from "./platform";
import type { Text } from "./i18n";

/** Abschnitte im Seitenmenü (angelehnt an das Hub-Menü). Reihenfolge = Anzeige. */
export const SECTIONS = [
  { id: "congress", title: { de: "Congress", en: "Congress" } },
  { id: "community", title: { de: "Mitmachen", en: "Participate" } },
  { id: "personal", title: { de: "Persönlich", en: "Personal" } },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

interface ModuleBase {
  /** Eindeutige ID, wird auch als Route benutzt (#/<id>). */
  id: string;
  title: Text;
  /** Name eines Bootstrap-Icons, siehe https://icons.getbootstrap.com */
  icon: string;
  /** Abschnitt im Seitenmenü. Ohne Abschnitt erscheint das Modul nicht im Menü (z. B. Start). */
  section?: SectionId;
  /** Sortierung innerhalb des Abschnitts, kleiner = weiter oben. */
  order?: number;
  /** Nur auf diesen Plattformen anzeigen. Leer/undefiniert = überall. */
  platforms?: Platform[];
}

export interface NativeModule extends ModuleBase {
  kind: "native";
  /** Die Seite. Bekommt die restlichen Routen-Teile als `params`. */
  component: Component<{ params: string[] }>;
}

export interface WebModule extends ModuleBase {
  kind: "web";
  /** Ziel-URL. Bekommt die aktuelle Veranstaltung und Sprache. */
  url: (event: EventConfig, lang: "de" | "en") => string;
}

export type AppModule = NativeModule | WebModule;

/** Kurzform für Hub-Seiten: webModule({ id, title, icon, path: "board/" }) */
export function webModule(
  def: Omit<WebModule, "kind" | "url"> & { path: string; localized?: boolean },
): WebModule {
  const { path, localized = true, ...rest } = def;
  return {
    ...rest,
    kind: "web",
    url: (event, lang) => `${event.hubBase}/${localized ? lang + "/" : ""}${path.replace(/^\//, "")}`,
  };
}

export function nativeModule(def: Omit<NativeModule, "kind">): NativeModule {
  return { ...def, kind: "native" };
}

export function sortModules(mods: AppModule[], platform: Platform): AppModule[] {
  return mods
    .filter((m) => !m.platforms?.length || m.platforms.includes(platform))
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
}
