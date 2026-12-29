// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { homeBlocks, parseNav } from "./site.svelte";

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

it("homeBlocks: Streams und Vorträge als Daten, der Rest bereinigt und in der Reihenfolge des Hubs", () => {
  const root = doc(`<div class="hub-vlayout">
    <div class="hub-hlayout"><div class="hub-card"><div class="hub_voc_player"></div><a class="hub-btn" href="/congress/2026/hub/de/room/saal-1/">access</a></div></div>
    <div class="hub-row"><div class="hub-col"><p onclick="x()">Hallo<script>alert(1)</script></p></div>
      <div class="hub-col"><section class="hub-widget"><a class="hub-event__name" href="/congress/2026/hub/de/event/vortrag/">V</a></section></div></div>
    <div class="hub-row"><div class="hub-col"> </div></div></div>`).querySelector(".hub-vlayout")!;
  expect(homeBlocks(root, BASE, { hubBase: "https://events.ccc.de/congress/2026/hub" })).toEqual([
    { type: "streams", rooms: [{ slug: "saal-1", name: "access" }] },
    { type: "html", html: "<p>Hallo</p>" },
    { type: "events", title: "", slugs: ["vortrag"] },
  ]);
});
