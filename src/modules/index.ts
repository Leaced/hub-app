/**
 * Alle Seiten und Menüeinträge der App.
 *
 * Aufbau und Reihenfolge wie das Standard-Menü des Hubs
 * (core/management/commands/create_conference.py im Hub-Code), ergänzt um native Seiten.
 *
 * - Native Seite: Ordner src/modules/<name>/ mit module.ts anlegen (Vorlage: assemblies/)
 *   und hier eintragen.
 * - Hub-Seite: webModule({ … path }) – Pfad relativ zum Hub der Veranstaltung.
 * - Keine festen externen Links: Solche nennt nur das Menü des Hubs selbst ($lib/hub/menu.ts).
 * - Native Seite mit Parametern: routeModule({ … target, params }).
 *
 * section: "conference" | "visitors" | "mycongress" (SECTIONS in $lib/core/modules.ts).
 * Ohne section erscheint der Eintrag nicht im Menü.
 *
 * Ohne API-Token zeigt das Menü nur „Anmelden“ (App.svelte, PUBLIC_MODULES).
 * Einträge, die der Hub der Veranstaltung (noch) nicht hat, blendet
 * $lib/hub/features.svelte.ts aus (MODULE_REQUIREMENTS).
 */
import { routeModule, webModule, type AppModule } from "$lib/core/modules";
import home from "./home/module";
import schedule from "./schedule/module";
import assemblies from "./assemblies/module";
import projects from "./projects/module";
import rooms from "./rooms/module";
import tags from "./tags/module";
import badges from "./badges/module";
import messages from "./messages/module";
import users from "./users/module";
import settings from "./settings/module";
import login from "./login/module";
import events from "./events/module";
import crash from "./crash/module";
import profile from "./profile/module";
import wiki from "./wiki/module";
import exchanges from "./exchanges/module";
import favoritesImport from "./import/module";

/** Seiten, die auch ohne Token erreichbar sind (alles andere braucht eine Anmeldung). */
export const PUBLIC_MODULES = ["login", "events", "crash"];

export const modules: AppModule[] = [
  // --- Konferenz ---
  home, // Willkommen (10)
  schedule, // Fahrplan und Events (20)
  routeModule({ id: "sos", title: { de: "Self-organized Sessions", en: "Self-organized Sessions" }, icon: "person-video3", section: "conference", order: 21, target: "schedule", params: ["sos"] }),
  wiki, // 110 – nativ lesbar, Bearbeiten im Hub
  webModule({ id: "wiki-history", title: { de: "Letzte Änderungen (Wiki)", en: "Recent changes (Wiki)" }, icon: "book", section: "conference", order: 111, path: "wiki_/history/" }),
  exchanges, // 113 – nur lesbar
  assemblies, // 120
  projects, // 300
  routeModule({ id: "badges-all", title: { de: "Badges", en: "Badges" }, icon: "award", section: "conference", order: 400, target: "badges", params: ["all"] }),

  // --- Besucher ---
  routeModule({ id: "venue", title: { de: "Gebäude", en: "Venue" }, icon: "buildings", section: "visitors", order: 15, target: "wiki", params: ["p", "venue"] }),
  webModule({ id: "board", title: { de: "Bulletin Board", en: "Bulletin Board" }, icon: "clipboard-fill", section: "visitors", order: 20, path: "board/" }),

  // --- Mein Congress ---
  badges, // Meine Badges (10)
  routeModule({ id: "my-schedule", title: { de: "Mein Fahrplan", en: "My Schedule" }, icon: "stars", section: "mycongress", order: 200, target: "schedule", params: ["my"] }),
  messages, // 300
  settings, // 1000

  // ohne Menüeintrag
  rooms,
  tags,
  favoritesImport,
  users,
  profile,
  events,
  crash,
  // nur ohne Token
  login,
];
