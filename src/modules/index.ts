/**
 * Alle Seiten der App.
 *
 * - Native Seite hinzufügen: Ordner src/modules/<name>/ mit module.ts anlegen
 *   (Vorlage: assemblies/) und hier importieren.
 * - Hub-Seite hinzufügen: eine Zeile webModule({...}) unten ergänzen.
 * - Seite entfernen: Zeile löschen oder auskommentieren.
 *
 * nav: "main" = untere Leiste (max. 5 sinnvoll), "more" = Menü "Mehr", "hidden" = nur per Link.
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
  webModule({ id: "schedule", title: { de: "Fahrplan", en: "Schedule" }, icon: "calendar-week", path: "schedule/", nav: "main", order: 10 }),
  webModule({ id: "board", title: { de: "Brett", en: "Board" }, icon: "pin-angle", path: "board/", nav: "main", order: 40 }),
  webModule({ id: "projects", title: { de: "Projekte", en: "Projects" }, icon: "lightbulb", path: "projects/", nav: "more", order: 50 }),
  webModule({ id: "wiki", title: { de: "Wiki", en: "Wiki" }, icon: "journal-text", path: "wiki/", nav: "more", order: 60 }),
  webModule({ id: "profile", title: { de: "Mein Hub-Profil", en: "My Hub profile" }, icon: "person-circle", path: "me/", nav: "more", order: 70 }),
];
