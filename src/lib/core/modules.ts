/**
 * Modul-System.
 *
 * Jede Seite bzw. jeder Menüeintrag ist ein Modul. Es gibt drei Arten:
 *
 * 1. Native Module – eigene Svelte-Komponente, Daten z. B. aus der Hub-API.
 * 2. Routen-Einträge – Menüeintrag, der eine native Seite mit Parametern öffnet
 *    (z. B. "Mein Fahrplan" = Fahrplan mit Favoriten-Filter): routeModule().
 * 3. Web-Module – öffnen eine Seite des Hubs in der eingebauten Webansicht bzw. einen
 *    externen Link im Browser: webModule() / linkModule().
 *
 * Neue Seite = neues Modul anlegen und in src/modules/index.ts eintragen.
 * Das Seitenmenü baut sich automatisch aus `section` und `order` auf.
 */
import type { Component } from "svelte";
import type { EventConfig } from "$lib/config/events";
import type { Platform } from "./platform";
import type { Text } from "./i18n";

/**
 * Abschnitte im Seitenmenü – wie die Kategorien im Hub
 * (core/management/commands/create_conference.py: Konferenz, Besucher, Mein Congress).
 */
export const SECTIONS = [
  { id: "conference", title: { de: "Konferenz", en: "Conference" } },
  { id: "visitors", title: { de: "Besucher", en: "Visitors" } },
  { id: "mycongress", title: { de: "Mein Congress", en: "My Congress" } },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

interface ModuleBase {
  /** Eindeutige ID, wird auch als Route benutzt (#/<id>). */
  id: string;
  title: Text;
  /** Name eines Bootstrap-Icons, siehe https://icons.getbootstrap.com */
  icon: string;
  /**
   * Abschnitt im Seitenmenü (eingebaut: SECTIONS; aus dem Hub-Menü: "hub-<n>").
   * Ohne Abschnitt erscheint das Modul nicht im Menü (z. B. Profil).
   */
  section?: SectionId | (string & {});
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

export interface RouteModule extends ModuleBase {
  kind: "route";
  /** ID des nativen Moduls, das geöffnet wird */
  target: string;
  params: string[];
}

export type AppModule = NativeModule | WebModule | RouteModule;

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

/** Absoluter Link; {year} und {slug} werden aus der Veranstaltung ersetzt. */
export function linkModule(def: Omit<WebModule, "kind" | "url"> & { href: string }): WebModule {
  const { href, ...rest } = def;
  return {
    ...rest,
    kind: "web",
    url: (event) => href.replaceAll("{year}", event.start.slice(0, 4)).replaceAll("{slug}", event.id),
  };
}

export function routeModule(def: Omit<RouteModule, "kind">): RouteModule {
  return { ...def, kind: "route" };
}

export function nativeModule(def: Omit<NativeModule, "kind">): NativeModule {
  return { ...def, kind: "native" };
}

export function sortModules(mods: AppModule[], platform: Platform): AppModule[] {
  return mods
    .filter((m) => !m.platforms?.length || m.platforms.includes(platform))
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
}
