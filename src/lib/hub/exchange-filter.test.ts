// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { emptyExchangeFilter, filterEntries } from "./exchange-filter";
import type { ExchangeEntry } from "./exchanges";

const entry = (id: number, type: string, category: string, html = "<p>x</p>"): ExchangeEntry => ({ id: String(id), title: `Eintrag ${id}`, type, category, owner: { name: "Ada", route: null }, created: "", until: "", html, inactive: false, report: "" });
const list = [entry(1, "Angebot", "Hardware"), entry(2, "Anfrage", "Hardware"), entry(3, "Anfrage", "social"), entry(4, "Tausch", ""), entry(5, "Angebot", "merch", "<p>Kabel &amp; Stecker</p><p>DECT 1234</p>")];
const f = (over = {}) => ({ ...emptyExchangeFilter(), ...over });

describe("filterEntries", () => {
  it("mehrere Werte je Gruppe: einer davon genügt; Gruppen zusammen: alle", () => {
    expect(filterEntries(list, f({ types: ["Angebot", "Tausch"] })).shown.map((e) => e.id)).toEqual(["1", "4", "5"]);
    expect(filterEntries(list, f({ types: ["Angebot"], categories: ["Hardware", "social"] })).shown.map((e) => e.id)).toEqual(["1"]);
  });
  it("eine Gruppe zählt nach den anderen Filtern, nicht nach sich selbst", () => {
    const r = filterEntries(list, f({ types: ["Anfrage"] }));
    expect(r.types.find((x) => x.name === "Angebot")?.count).toBe(2);
    expect(r.categories).toEqual([{ name: "Hardware", count: 1 }, { name: "social", count: 1 }, { name: "merch", count: 0 }]);
  });
});
