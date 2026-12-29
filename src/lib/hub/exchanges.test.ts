// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { parseExchangeOverview, parseExchangePage } from "./exchanges";

const ev = { hubBase: "https://events.ccc.de/congress/2026/hub" };
const H = ev.hubBase;
const B = "/congress/2026/hub/de";
const page = (title: string, content: string) =>
  new DOMParser().parseFromString(
    `<html><body><nav><a href="${B}/exchanges/">Tauschbörsen</a></nav><main id="content"><div class="hub-top-nav"><h1 class="hub-head-page">${title}</h1></div>${content}</main></body></html>`,
    "text/html",
  );

// Aufbau wie exchanges/components/list_entry.html.j2
const card = (id: number, title: string, over: { category?: string; until?: string; owner?: string; text?: string } = {}) => `
  <li class="mb-3"><article class="hub-card hub-vlayout">
    <div class="card-header"><h4 class="mb-0">${title}</h4></div>
    <div class="hub-tags">
      <div class="hub-tag hub-tag--primary">Angebot</div>
      ${over.category ? `<a class="hub-tag hub-tag--outline" href="${B}/exchanges/hardware/cat:kabel/"><div class="hub-tag__text">${over.category}</div></a>` : ""}
      <a class="hub-tag hub-tag--user" href="${B}/${over.owner ?? "user/ada"}/"><i class="bi bi-person-fill"></i><div class="hub-tag__text"><bdi>Ada</bdi></div></a>
    </div>
    <div class="hub-tags"><span>von</span><time datetime="2026-12-26 10:00:00+00:00">26.12.</time>
      ${over.until ? `<span>bis</span><time datetime="${over.until}">x</time>` : ""}</div>
    <div class="card-body">
      <section class="hub-markdown">${over.text ?? "<p>Zwei Stück</p>"}</section>
      <section class="hub-markdown"><p><em>Kontaktdaten</em>: DECT 1234</p></section>
    </div>
    <footer><ul><li><a href="${B}/report/?kind=exchange&kind_data=${id}&next=%2Fx" title="Melden"><svg><title>Melden</title></svg></a></li></ul></footer>
  </article></li>`;

describe("parseExchangeOverview", () => {
  it("liest Börsen und Einleitung", () => {
    const doc = page(
      "Tauschbörsen",
      `<div class="hub-vlayout-l"><div class="hub-markdown"><p>Bitte <b>fair</b> bleiben.</p></div>
       <div><h2>Verfügbare Tauschbörsen</h2><div class="hub-list"><a class="hub-list-item" href="${B}/exchanges/hardware/"><div class="hub-text-list-item-title">Hardware</div><p>Kabel und mehr</p></a></div></div></div>`,
    );
    expect(parseExchangeOverview(doc, `${H}/de/exchanges/`, ev)).toEqual({
      intro: "<p>Bitte <b>fair</b> bleiben.</p>",
      exchanges: [{ slug: "hardware", title: "Hardware", description: "Kabel und mehr" }],
    });
  });
  it("keine Börsen", () => {
    const doc = page("Tauschbörsen", `<div class="hub-vlayout-l"><div><h2>Verfügbar</h2><p class="hub-empty-section">Keine.</p></div></div>`);
    expect(parseExchangeOverview(doc, `${H}/de/exchanges/`, ev)).toEqual({ intro: "", exchanges: [] });
  });
});

describe("parseExchangePage", () => {
  const url = `${H}/de/exchanges/hardware/`;
  it("liest Einträge mit allen Angaben und die nächste Seite", () => {
    const doc = page(
      "Hardware",
      `<form data-filter-form></form><ul class="list-unstyled">${card(7, "Netzwerkkabel", { category: "Kabel", until: "2026-12-30 12:00:00+00:00", text: `<p onclick="x()">Hallo<script>alert(1)</script></p>` })}${card(8, "Lötkolben", { owner: "profile/ABC12" })}</ul>
       <h2>Inaktive Einträge</h2><ul class="list-unstyled">${card(3, "Weg")}</ul>
       <ul><li><a class="btn" href="${B}/exchanges/hardware/?page=2">Weiter</a></li></ul>`,
    );
    const { page: p, next } = parseExchangePage(doc, url, ev);
    expect(p.title).toBe("Hardware");
    expect(p.html).toBe("");
    expect(p.entries).toMatchObject([
      { id: "7", title: "Netzwerkkabel", type: "Angebot", category: "Kabel", owner: { name: "Ada", route: ["users", "ada"] }, created: "2026-12-26T10:00:00.000Z", until: "2026-12-30T12:00:00.000Z", inactive: false },
      { id: "8", category: "", owner: { route: ["users", "profile", "ABC12"] }, until: "", inactive: false },
      { id: "3", inactive: true },
    ]);
    expect(p.entries[0].report).toBe(`${H}/de/report/?kind=exchange&kind_data=7&next=%2Fx`);
    expect(p.entries[0].html).toContain("DECT 1234");
    expect(p.entries[0].html).not.toMatch(/script|onclick/);
    expect(next).toBe(`${H}/de/exchanges/hardware/?page=2`);
    expect(parseExchangePage(doc, next, ev).next).toBe("");
  });
  it("nimmt die Nummer aus dem Link im Titel, auch ohne Melden-Link", () => {
    const doc = page("Hardware", `<ul>${card(9, `<a href="${B}/exchanges/hardware/entry/9/">Kabel</a>`).replace(/<footer>.*<\/footer>/, "")}</ul>`);
    expect(parseExchangePage(doc, url, ev).page.entries).toMatchObject([{ id: "9", title: "Kabel", category: "", report: "" }]);
  });
  it("Kategorie auch auf der Seite eines Eintrags, wo ihr Link keinen Filter enthält", () => {
    const doc = page("Hardware", card(9, "Kabel", { category: "Kabel" }).replace("hardware/cat:kabel/", "hardware/"));
    expect(parseExchangePage(doc, `${url}entry/9/`, ev).page.entries).toMatchObject([{ id: "9", category: "Kabel", owner: { name: "Ada" } }]);
  });
  it("unterscheidet leere Börse und unbekannten Seitenaufbau", () => {
    expect(parseExchangePage(page("Hardware", `<form data-filter-form></form>`), url, ev).page).toMatchObject({ entries: [], html: "" });
    expect(parseExchangePage(page("Hardware", `<section class="neu"><p>Kabel zu verschenken</p></section>`), url, ev).page).toMatchObject({ entries: [], html: "<p>Kabel zu verschenken</p>" });
  });
});
