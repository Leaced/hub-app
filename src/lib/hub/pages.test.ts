// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { parseWikiIndex, parseWikiPage, wikiUrl } from "./pages";
import { sanitize } from "./wiki";

const ev = { hubBase: "https://events.ccc.de/congress/2026/hub" };
const H = ev.hubBase;
const doc = (html: string) => new DOMParser().parseFromString(html, "text/html");

describe("sanitize", () => {
  const clean = (html: string) => {
    const d = doc(`<article>${html}</article>`);
    const root = d.querySelector("article")!;
    sanitize(root, `${H}/de/wiki/start/`, ev);
    return root.innerHTML;
  };

  it("entfernt alles Aktive", () => {
    const out = clean(
      `<p onclick="x()" style="color:red">Hallo <script>alert(1)</script><iframe src="https://evil"></iframe></p>` +
        `<img src="x" onerror="alert(2)"><img src="http://unsicher/a.png"><form action="/x"><input name="a"><button>Senden</button></form>` +
        `<a href="javascript:alert(3)">böse</a><svg><script>alert(4)</script></svg><div class="foo"><span>Text</span></div>`,
    );
    expect(out).not.toMatch(/script|onclick|onerror|style=|iframe|javascript:|<form|<input|<button|<svg|<div|<span/i);
    expect(out).toContain("Hallo");
    expect(out).toContain("Text");
    expect(out).toContain("<a>böse</a>");
    // relative Bildadresse wird gegen die Hub-Seite aufgelöst, http verworfen
    expect(out).toContain(`src="${H}/de/wiki/start/x"`);
    expect(out).not.toContain("unsicher");
  });

  it("schreibt Links um und markiert fehlende Wiki-Seiten", () => {
    const out = clean(
      `<a class="internal" href="/congress/2026/hub/de/wiki/venue/">Gebäude</a>` +
        `<a class="internal-nonexist" href="/congress/2026/hub/de/wiki/neu/">Neu</a>` +
        `<a href="https://example.org/">extern</a>`,
    );
    expect(out).toContain(`href="#/wiki/p/venue"`);
    expect(out).toMatch(/href="#\/wiki\/p\/neu"[^>]*data-missing/);
    expect(out).toContain(`rel="noopener noreferrer"`);
  });

  it("behält Sprungmarken (mit Vorsatz) und Hinweiskästen", () => {
    const out = clean(
      `<h1 id="oben">Titel</h1><h2 id="anreise">Anreise</h2><p><a href="#anreise">zur Anreise</a><a href="#">leer</a></p>` +
        `<div class="mx-1 hub-alert hub-alert--warning"><p>Achtung</p></div><h3 id='a"b'>kaputt</h3>`,
    );
    expect(out).toContain(`<h2 id="w-oben">Titel</h2>`);
    expect(out).toContain(`<h2 id="w-anreise">Anreise</h2>`);
    expect(out).toContain(`href="#w-anreise" data-anchor="w-anreise"`);
    expect(out).toContain(`<a>leer</a>`);
    expect(out).toContain(`<aside data-alert="warning"><p>Achtung</p></aside>`);
    expect(out).toContain(`<h3>kaputt</h3>`);
  });
});

describe("parseWikiPage", () => {
  const page = (body: string) => doc(`<main id="content"><div class="hub-top-nav"><h1 class="hub-head-page">Wiki: Gebäude</h1></div>${body}</main>`);

  it("liest Titel und Inhalt", () => {
    const p = parseWikiPage(page(`<div class="hub-card"><article class="hub-text"><section class="hub-markdown"><p>Hallo</p></section></article></div>`), `${H}/de/wiki/venue/`, ev, "venue");
    expect(p).toEqual({ status: "ok", title: "Gebäude", html: "<p>Hallo</p>", url: `${H}/de/wiki/venue/` });
  });
  it("liest Seiten auch bei unbekanntem Aufbau – ohne Kopf, Knöpfe und doppelten Titel", () => {
    const d = doc(
      `<nav><a href="/x">Menü</a></nav><main id="content"><div id="messages"><div class="hub-alert hub-alert--danger">Hinweis der Konferenz</div></div>
       <h1>start</h1><div class="hub-top-nav"><form><input></form></div><a class="btn" href="history/">Verlauf</a>
       <div class="neu"><h2>start</h2><p>Willkommen im Wiki</p></div></main><footer>Impressum</footer>`,
    );
    const p = parseWikiPage(d, `${H}/de/wiki/start/`, ev, "start");
    expect(p).toMatchObject({ status: "ok", title: "start" });
    const html = p.status === "ok" ? p.html : "";
    expect(html).toContain("<p>Willkommen im Wiki</p>");
    expect(html).not.toMatch(/Verlauf|Hinweis|Impressum|Menü/);
  });
  it("hält fremde Antworten nicht für eine fehlende Seite", () => {
    expect(() => parseWikiPage(doc("<title>Bitte warten</title><p>Prüfung</p>"), "u", ev, "x")).toThrow(/Bitte warten/);
  });
  it("erkennt fehlende und private Seiten", () => {
    expect(parseWikiPage(page(`<div class="alert">Diese Seite existiert nicht.</div>`), "u", ev, "x").status).toBe("missing");
    expect(parseWikiPage(page(`<div class="hub-alert hub-alert--warning">This page does not exist.</div>`), "u", ev, "x").status).toBe("missing");
    expect(parseWikiPage(page(`<div class="hub-alert hub-alert--danger">This Page is private.</div>`), "u", ev, "x").status).toBe("private");
  });
});

describe("parseWikiIndex", () => {
  it("gruppiert nach Namensraum und überspringt das Seitenmenü", () => {
    const d = doc(`<nav class="hub-main-navbar"><a href="${H}/de/wiki/start/">Wiki</a></nav><main>
      <ul><li>Allgemeine Seiten<ul>
        <li><a href="/congress/2026/hub/de/wiki/venue/">Gebäude</a></li>
        <li><a href="/congress/2026/hub/de/wiki/start/">Start</a></li></ul></li>
      <li><a href="/congress/2026/hub/de/wiki/team/list/">team</a><ul>
        <li><a href="/congress/2026/hub/de/wiki/team/plan/">Plan</a></li></ul></li></ul></main>`);
    expect(parseWikiIndex(d, `${H}/de/wiki/list/`, ev)).toEqual([
      { namespace: "", pages: [{ title: "Gebäude", path: ["venue"] }, { title: "Start", path: ["start"] }] },
      { namespace: "team", pages: [{ title: "Plan", path: ["team", "plan"] }] },
    ]);
  });
});

describe("wikiUrl", () => {
  it("baut Seiten- und Unterseiten-Adressen", () => {
    expect(wikiUrl(ev, "de", ["venue"])).toBe(`${H}/de/wiki/venue/`);
    expect(wikiUrl(ev, "en", ["team", "plan"], "edit")).toBe(`${H}/en/wiki/team/plan/edit/`);
  });
});
