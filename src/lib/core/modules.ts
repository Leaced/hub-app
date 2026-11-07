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
 */
import type { Component } from "svelte";
import type { EventConfig } from "$lib/config/events";
import type { Platform } from "./platform";
import type { Text } from "./i18n";

/** Wo das Modul in der Navigation erscheint. */
export type NavSlot = "main" | "more" | "hidden";

interface ModuleBase {
  /** Eindeutige ID, wird auch als Route benutzt (#/<id>). */
  id: string;
  title: Text;
  /** Name eines Bootstrap-Icons, siehe https://icons.getbootstrap.com */
  icon: string;
  nav?: NavSlot;
  /** Sortierung in der Navigation, kleiner = weiter vorne. */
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
