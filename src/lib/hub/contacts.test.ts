// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { parseContacts } from "./contacts";
import { hasTag, tagsOf } from "./tags";
import { linkTarget } from "./wiki";

const ev = { hubBase: "https://events.ccc.de/congress/2026/hub" };
const url = `${ev.hubBase}/de/assembly/beispiel/`;
const B = "/congress/2026/hub/de";
/** Aufbau wie assembly.html.j2 */
const page = (facts: string) =>
  new DOMParser().parseFromString(
    `<main id="content"><h1>Beispiel</h1><div class="hub-object-head"><div class="hub-object-head__facts">${facts}<div class="hub-tags"><a href="${B}/tag/diy/"><bdi>diy</bdi></a></div></div></div>
     <ul class="hub-list"><li><a href="${B}/user/fremd/"><bdi>Fremd</bdi></a></li></ul></main>`,
    "text/html",
  );

describe("parseContacts", () => {
  it("liest die Kontakte einer Assembly, aber weder Tags noch Personen aus Listen", () => {
    const doc = page(`<dl class="hub-facts"><dt>Kontakte</dt><dd><a href="${B}/user/ada/"><bdi>Ada (sie/ihr)</bdi></a>, <a href="${B}/user/grace/"><bdi>Grace</bdi></a></dd></dl>`);
    expect(parseContacts(doc, url, ev)).toEqual([
      { name: "Ada (sie/ihr)", route: ["users", "ada"] },
      { name: "Grace", route: ["users", "grace"] },
    ]);
  });
  it("Projekt einer Assembly nennt keine Person", () => {
    expect(parseContacts(page(`<dl class="hub-facts"><dt>Organisiert von</dt><dd><a href="${B}/assembly/x/">Assembly X</a></dd></dl>`), url, ev)).toEqual([]);
  });
  it("ohne Link (Archiv) und mit fremder Adresse nur der Name", () => {
    const doc = page(`<dl class="hub-facts"><dt>Kontakte</dt><dd><bdi>Ada</bdi>, <a href="https://example.org/user/eve/"><bdi>Eve</bdi></a></dd></dl>`);
    expect(parseContacts(doc, url, ev)).toEqual([
      { name: "Ada", route: null },
      { name: "Eve", route: null },
    ]);
  });
});

describe("Tags", () => {
  it("nimmt nur Texte und vergleicht ohne Groß- und Kleinschreibung", () => {
    expect(tagsOf(["DIY", "DIY", "", null, { name: "x" }])).toEqual(["DIY"]);
    expect(tagsOf(undefined)).toEqual([]);
    expect(hasTag(["Straßenmusik", "DIY"], "diy")).toBe(true);
    expect(hasTag(["DIY-Kram"], "diy")).toBe(false);
  });
  it("Links auf Tags öffnen die App", () => {
    expect(linkTarget(`${ev.hubBase}/de/tag/k%C3%BCche%20%26%20bar/`, ev)).toEqual({ kind: "app", route: ["tags", "küche & bar"] });
  });
});
