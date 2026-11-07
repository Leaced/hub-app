/**
 * Alle Seiten der App.
 *
 * - Native Seite hinzufügen: Ordner src/modules/<name>/ mit module.ts anlegen
 *   (Vorlage: assemblies/) und hier importieren.
 * - Hub-Seite hinzufügen: eine Zeile webModule({...}) unten ergänzen.
 * - Seite entfernen: Zeile löschen oder auskommentieren.
 *
 * section: Abschnitt im Seitenmenü ("congress", "community", "personal", siehe SECTIONS in
 *          $lib/core/modules.ts). Ohne section erscheint die Seite nicht im Menü.
 */
import { webModule, type AppModule } from "$lib/core/modules";
import home from "./home/module";
import assemblies from "./assemblies/module";
import badges from "./badges/module";
import settings from "./settings/module";

export const modules: AppModule[] = [
  home,
  assemblies,
  badges,
  settings,

  // Hub-Seiten in der eingebauten Webansicht
  webModule({ id: "schedule", title: { de: "Fahrplan", en: "Schedule" }, icon: "calendar-week", path: "schedule/", section: "congress", order: 10 }),
  webModule({ id: "board", title: { de: "Brett", en: "Board" }, icon: "pin-angle", path: "board/", section: "community", order: 10 }),
  webModule({ id: "projects", title: { de: "Projekte", en: "Projects" }, icon: "lightbulb", path: "projects/", section: "congress", order: 30 }),
  webModule({ id: "wiki", title: { de: "Wiki", en: "Wiki" }, icon: "journal-text", path: "wiki/", section: "community", order: 20 }),
  webModule({ id: "profile", title: { de: "Mein Hub-Profil", en: "My Hub profile" }, icon: "person-circle", path: "me/", section: "personal", order: 20 }),
];
