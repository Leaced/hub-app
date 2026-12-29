/**
 * Seitenmenü der App aus dem Menü des Hubs (site.svelte.ts → parseNav).
 *
 * Gleiche Kategorien, Einträge, Bezeichnungen und Symbole wie im Hub. Was es in der App
 * nativ gibt, öffnet die App-Seite (siehe linkTarget in wiki.ts), der Rest die Hub-Seite.
 * Abweichungen:
 *  - Nachrichten fehlen im Menü (Kachel „Nachrichten“ oben)
 *  - „Events“ und „Fahrplan“ sind in der App eine Seite → ein Eintrag
 *  - Maschinenraum (Backoffice) fehlt: Verwalten ist kein Ziel der App
 *  - Dazu kommen die Einstellungen der App. Alles andere (auch Links nach außen) steht nur da, wenn der Hub es nennt
 */
import type { EventConfig } from "$lib/config/events";
import type { AppModule } from "$lib/core/modules";
import { linkTarget } from "./wiki";
import type { HubNavItem } from "./site.svelte";

export interface MenuSection {
  id: string;
  title: string;
}

export interface MenuContext {
  ev: Pick<EventConfig, "hubBase">;
  /** IDs der nativen Module, die es gibt */
  native: Set<string>;
  settings?: AppModule;
}

export function menuFromHubNav(nav: HubNavItem[], ctx: MenuContext): { sections: MenuSection[]; items: AppModule[] } {
  const sections: MenuSection[] = [];
  const items: AppModule[] = [];
  const sectionFor = (title: string) => {
    let s = sections.find((x) => x.title === title);
    if (!s) {
      s = { id: `hub-${sections.length}`, title };
      sections.push(s);
    }
    return s.id;
  };

  const backoffice = `${ctx.ev.hubBase}/backoffice`;

  nav.forEach((n, i) => {
    if (n.url === backoffice || n.url.startsWith(`${backoffice}/`)) return;
    const base = { id: `hub-${i}`, title: n.label || n.title, icon: n.icon, section: sectionFor(n.category), order: i };
    const target = linkTarget(n.url, ctx.ev);
    if (!target) return;
    const route = target.kind === "app" ? target.route : null;
    if (route) {
      if (route[0] === "messages") return; // gibt es als Kachel
      if (ctx.native.has(route[0])) {
        if (route.join("/") === "schedule") {
          const same = items.find((m) => m.kind === "route" && m.target === "schedule" && !m.params.length);
          if (same) {
            // Bezeichnung des Fahrplans gewinnt, egal welcher Eintrag zuerst kommt
            if (!/\/events\//.test(n.url)) Object.assign(same, { title: base.title, icon: base.icon });
            return;
          }
        }
        items.push({ ...base, kind: "route", target: route[0], params: route.slice(1) });
        return;
      }
    }
    const url = n.url;
    items.push({ ...base, kind: "web", url: () => url });
  });

  // ans Ende der letzten Kategorie
  if (ctx.settings && !items.some((m) => m.kind === "route" && m.target === "settings")) {
    items.push({ ...ctx.settings, section: sections.at(-1)?.id ?? sectionFor("Hub"), order: nav.length });
  }
  return { sections, items };
}
