/**
 * Alle Seiten und Menüeinträge der App.
 *
 * Aufbau und Reihenfolge wie das Standard-Menü des Hubs
 * (core/management/commands/create_conference.py im Hub-Code), ergänzt um native Seiten.
 *
 * - Native Seite: Ordner src/modules/<name>/ mit module.ts anlegen (Vorlage: assemblies/)
 *   und hier eintragen.
 * - Hub-Seite: webModule({ … path }) – Pfad relativ zum Hub der Veranstaltung.
 * - Externer Link: linkModule({ … href }) – {year}/{slug} werden ersetzt.
 * - Native Seite mit Parametern: routeModule({ … target, params }).
 *
 * section: "conference" | "visitors" | "mycongress" (SECTIONS in $lib/core/modules.ts).
 * Ohne section erscheint der Eintrag nicht im Menü.
 *
 * Ohne API-Token zeigt das Menü nur „Anmelden“ (App.svelte, PUBLIC_MODULES).
 * Einträge, die der Hub der Veranstaltung (noch) nicht hat, blendet
 * $lib/hub/features.svelte.ts aus (MODULE_REQUIREMENTS).
 */
import { linkModule, routeModule, webModule, type AppModule } from "$lib/core/modules";
import home from "./home/module";
import schedule from "./schedule/module";
import assemblies from "./assemblies/module";
import projects from "./projects/module";
import rooms from "./rooms/module";
import badges from "./badges/module";
import messages from "./messages/module";
import users from "./users/module";
import settings from "./settings/module";
import login from "./login/module";
import events from "./events/module";
import crash from "./crash/module";
import profile from "./profile/module";

/** Seiten, die auch ohne Token erreichbar sind (alles andere braucht eine Anmeldung). */
export const PUBLIC_MODULES = ["login", "events", "crash"];

export const modules: AppModule[] = [
  // --- Konferenz ---
  home, // Willkommen (10)
  routeModule({ id: "events-now", title: { de: "Events (Jetzt)", en: "Events (now)" }, icon: "calendar-event", section: "conference", order: 19, target: "schedule", params: ["now"] }),
  schedule, // Fahrplan (20)
  routeModule({ id: "sos", title: { de: "Self-organized Sessions", en: "Self-organized Sessions" }, icon: "person-video3", section: "conference", order: 21, target: "schedule", params: ["sos"] }),
  linkModule({ id: "lightning", title: { de: "Lightning Talks", en: "Lightning Talks" }, icon: "lightning", section: "conference", order: 22, href: "https://c3lt.de/" }),
  linkModule({ id: "streams", title: { de: "Streams", en: "Streams" }, icon: "camera-reels", section: "conference", order: 50, href: "https://streaming.media.ccc.de/{slug}/" }),
  webModule({ id: "wiki", title: { de: "Wiki", en: "Wiki" }, icon: "book", section: "conference", order: 110, path: "wiki/start" }),
  webModule({ id: "wiki-history", title: { de: "Letzte Änderungen (Wiki)", en: "Recent changes (Wiki)" }, icon: "book", section: "conference", order: 111, path: "wiki/history/" }),
  webModule({ id: "exchanges", title: { de: "Tauschbörsen", en: "Exchanges" }, icon: "shop", section: "conference", order: 113, path: "exchanges/" }),
  assemblies, // 120
  projects, // 300
  rooms, // 350 (im Hub nicht im Standardmenü, aber als Seite vorhanden)
  routeModule({ id: "badges-all", title: { de: "Badges", en: "Badges" }, icon: "award", section: "conference", order: 400, target: "badges", params: ["all"] }),
  webModule({ id: "backoffice", title: { de: "Maschinenraum", en: "Backoffice" }, icon: "wrench", section: "conference", order: 9001, path: "backoffice/", localized: false }),

  // --- Besucher ---
  linkModule({ id: "tickets", title: { de: "Tickets", en: "Tickets" }, icon: "ticket-perforated", section: "visitors", order: 10, href: "https://events.ccc.de/congress/{year}/infos/tickets.html" }),
  webModule({ id: "venue", title: { de: "Gebäude", en: "Venue" }, icon: "buildings", section: "visitors", order: 15, path: "wiki/venue" }),
  webModule({ id: "board", title: { de: "Bulletin Board", en: "Bulletin Board" }, icon: "clipboard-fill", section: "visitors", order: 20, path: "board/" }),
  linkModule({ id: "faq", title: { de: "FAQ", en: "FAQ" }, icon: "patch-question", section: "visitors", order: 30, href: "https://events.ccc.de/congress/{year}/infos/fundamentals-and-faq.html" }),

  // --- Mein Congress ---
  badges, // Meine Badges (10)
  routeModule({ id: "my-schedule", title: { de: "Mein Fahrplan", en: "My Schedule" }, icon: "stars", section: "mycongress", order: 200, target: "schedule", params: ["my"] }),
  messages, // 300
  settings, // 1000

  // ohne Menüeintrag
  users,
  profile,
  events,
  crash,
  // nur ohne Token
  login,
];
