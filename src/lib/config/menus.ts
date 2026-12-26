/**
 * Eingebauter Stand des Hub-Menüs je Veranstaltung – nur Rückfall, bis die App das aktuelle
 * Menü aus dem Hub gelesen hat (site.svelte.ts) oder falls das nicht klappt.
 * Stand 40C3: 26.12.2026.
 */
import type { Text } from "$lib/core/i18n";
import type { HubNavItem } from "$lib/hub/site.svelte";
import type { EventConfig } from "./events";

type Entry = [de: string, en: string, icon: string, path: string];
interface Category {
  title: { de: string; en: string };
  items: Entry[];
}

/** path: relativ zum Hub ({lang} wird ersetzt) oder absolute Adresse */
const MENUS: Record<string, Category[]> = {
  "40c3": [
    {
      title: { de: "Konferenz", en: "Conference" },
      items: [
        ["Willkommen", "Welcome", "rocket-takeoff", "{lang}/index/"],
        ["Fahrplan", "Schedule", "calendar-week", "{lang}/schedule/?mode=calendar#now"],
        ["Events", "Events", "calendar-event", "{lang}/events/"],
        ["Lightning Talks", "Lightning talks", "lightning", "https://events.ccc.de/2026/12/18/40c3-lightning-talks/"],
        ["Wiki", "Wiki", "book", "{lang}/wiki/start/"],
        ["Letzte Änderungen (Wiki)", "Recent changes (Wiki)", "book", "{lang}/wiki_history/"],
        ["Tauschbörsen", "Exchanges", "shop", "{lang}/exchanges/"],
        ["Assemblies", "Assemblies", "person-arms-up", "{lang}/assemblies/"],
        ["Projekte", "Projects", "lightbulb", "{lang}/projects/"],
        ["Badges", "Badges", "award", "{lang}/badges/"],
        ["Maschinenraum", "Backoffice", "wrench", "backoffice/"],
      ],
    },
    {
      title: { de: "Besucher", en: "Visitors" },
      items: [
        ["Tickets", "Tickets", "ticket-perforated", "https://events.ccc.de/congress/2026/infos/tickets/"],
        ["Gebäude", "Venue", "buildings", "{lang}/wiki/venue/"],
        ["Netzwerk", "Network", "router", "https://events.ccc.de/congress/2026/infos/network/"],
        ["FAQ", "FAQ", "patch-question", "https://events.ccc.de/congress/2026/infos/fundamentals-and-faq/"],
      ],
    },
    {
      title: { de: "Mein Congress", en: "My Congress" },
      items: [["Mein Fahrplan", "My Schedule", "stars", "{lang}/schedule/?mode=list&favorited=1&kind=all"]],
    },
  ],
};

export function builtinNav(ev: Pick<EventConfig, "id" | "hubBase">, lang: "de" | "en"): HubNavItem[] | null {
  const menu = MENUS[ev.id];
  if (!menu) return null;
  const pick = (t: Exclude<Text, string>) => t[lang];
  return menu.flatMap((c) =>
    c.items.map(([de, en, icon, path]) => ({
      category: pick(c.title),
      label: pick({ de, en }),
      title: "",
      icon,
      url: /^https:/.test(path) ? path : `${ev.hubBase}/${path.replace("{lang}", lang)}`,
    })),
  );
}
