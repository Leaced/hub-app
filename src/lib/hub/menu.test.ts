import { describe, expect, it } from "vitest";
import type { AppModule } from "$lib/core/modules";
import { menuFromHubNav } from "./menu";
import type { HubNavItem } from "./site.svelte";

const H = "https://events.ccc.de/congress/2026/hub";
const item = (category: string, label: string, url: string, icon = "x"): HubNavItem => ({ category, label, title: "", icon, url });
// Menü des 40C3-Hubs (Stand: noch nicht veröffentlicht) plus ein paar spätere Einträge
const nav = [
  item("Konferenz", "Willkommen", `${H}/de/`),
  item("Konferenz", "Wiki", `${H}/de/wiki/start`),
  item("Konferenz", "Assemblies", `${H}/de/assemblies/`),
  item("Konferenz", "Lightning Talks", "https://c3lt.de/"),
  item("Konferenz", "Streams", "https://streaming.media.ccc.de/40c3/"),
  item("Konferenz", "Maschinenraum", `${H}/backoffice/`),
  item("Besucher", "Tickets", "https://events.ccc.de/congress/2026/infos/tickets.html"),
  item("Mein Congress", "Nachrichten", `${H}/de/pm/inbox/`),
];
const extras = [
  { id: "settings", kind: "native", title: "Einstellungen", icon: "gear", component: null },
] as unknown as AppModule[];
const native = new Set(["home", "assemblies", "schedule", "messages", "rooms", "settings"]);

describe("menuFromHubNav", () => {
  it("übernimmt Kategorien und Reihenfolge des Hubs, nativ wo möglich", () => {
    const { sections, items } = menuFromHubNav(nav, { ev: { hubBase: H }, native, media: [], extras });
    expect(sections.map((s) => s.title)).toEqual(["Konferenz", "Besucher", "Mein Congress"]);
    const view = items.map((m) => [m.title, m.kind, m.kind === "route" ? [m.target, ...m.params].join("/") : ""]);
    expect(view).toEqual([
      ["Willkommen", "route", "home"],
      ["Wiki", "web", ""],
      ["Assemblies", "route", "assemblies"],
      ["Lightning Talks", "web", ""],
      ["Streams", "web", ""],
      ["Tickets", "web", ""],
      ["Einstellungen", "native", ""],
    ]);
    expect(items.find((m) => m.title === "Einstellungen")?.section).toBe(sections[2].id);
  });
});

describe("40C3-Menü (Stand 26.12.2026)", () => {
  const all = new Set([...native, "wiki", "wiki-history", "projects", "badges", "exchanges"]);
  it("Events und Fahrplan werden ein Eintrag, der Maschinenraum entfällt – egal in welcher Reihenfolge", () => {
    const f = item("Konferenz", "Fahrplan", `${H}/de/schedule/?mode=calendar#now`, "calendar-week");
    const e = item("Konferenz", "Events", `${H}/de/events/`, "calendar-event");
    const b = item("Konferenz", "Maschinenraum", `${H}/backoffice/`);
    for (const list of [[f, e, b], [b, e, f]]) {
      const { items } = menuFromHubNav(list, { ev: { hubBase: H }, native: all, media: [], extras: [] });
      expect(items.map((m) => [m.title, m.icon])).toEqual([["Fahrplan", "calendar-week"]]);
    }
  });
});
