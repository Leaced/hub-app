// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { parseNav } from "./site.svelte";

const BASE = "https://events.ccc.de/congress/2026/hub/de/index/";
const doc = (html: string) => new DOMParser().parseFromString(html, "text/html");

describe("parseNav", () => {
  it("liest das Menü über die Klassen des Hubs", () => {
    const nav = parseNav(
      doc(`<div class="hub-main-navbar-items"><div class="hub-main-navbar__category">Konferenz</div><ul>
        <li><a class="hub-main-navbar__item" href="/congress/2026/hub/de/events/"><i class="bi bi-calendar-event"></i><span>Events</span></a></li>
      </ul></div>`),
      BASE,
    );
    expect(nav).toHaveLength(1);
    expect(nav?.[0]).toMatchObject({ category: "Konferenz", label: "Events", url: "https://events.ccc.de/congress/2026/hub/de/events/" });
  });
  it("kommt ohne die Eintrags-Klassen aus und übergeht Klappmenüs", () => {
    const nav = parseNav(
      doc(`<nav id="hub-main-navbar"><button>Design</button><ul><li><a href="?theme=x">40C3 Design</a></li></ul>
        <h3>Besucher</h3><ul><li><a href="/congress/2026/hub/de/wiki/venue/">Gebäude</a></li></ul></nav>`),
      BASE,
    );
    expect(nav?.map((n) => [n.category, n.label])).toEqual([["Besucher", "Gebäude"]]);
  });
  it("meldet null, wenn es kein Menü gibt", () => {
    expect(parseNav(doc("<main>Wartung</main>"), BASE)).toBeNull();
  });
});
