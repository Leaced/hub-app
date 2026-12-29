// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { emptyExchangeFilter, entryText, filterEntries, popularCategories, toggled } from "./exchange-filter";
import type { ExchangeEntry } from "./exchanges";

const entry = (id: number, type: string, category: string, html = "<p>x</p>"): ExchangeEntry => ({ id: String(id), title: `Eintrag ${id}`, type, category, owner: { name: "Ada", route: null }, created: "", until: "", html, inactive: false, report: "" });
const list = [entry(1, "Angebot", "Hardware"), entry(2, "Anfrage", "Hardware"), entry(3, "Anfrage", "social"), entry(4, "Tausch", ""), entry(5, "Angebot", "merch", "<p>Kabel &amp; Stecker</p><p>DECT 1234</p>")];
const f = (over = {}) => ({ ...emptyExchangeFilter(), ...over });

describe("filterEntries", () => {
  it("zählt ohne Filter alles, häufigste zuerst", () => {
    const r = filterEntries(list, f());
    expect(r.shown).toHaveLength(5);
    expect(r.types).toEqual([{ name: "Anfrage", count: 2 }, { name: "Angebot", count: 2 }, { name: "Tausch", count: 1 }]);
    expect(r.categories).toEqual([{ name: "Hardware", count: 2 }, { name: "merch", count: 1 }, { name: "social", count: 1 }]);
  });
  it("mehrere Werte je Gruppe: einer davon genügt; Gruppen zusammen: alle", () => {
    expect(filterEntries(list, f({ types: ["Angebot", "Tausch"] })).shown.map((e) => e.id)).toEqual(["1", "4", "5"]);
    expect(filterEntries(list, f({ types: ["Angebot"], categories: ["Hardware", "social"] })).shown.map((e) => e.id)).toEqual(["1"]);
  });
  it("eine Gruppe zählt nach den anderen Filtern, nicht nach sich selbst", () => {
    const r = filterEntries(list, f({ types: ["Anfrage"] }));
    expect(r.types.find((x) => x.name === "Angebot")?.count).toBe(2);
    expect(r.categories).toEqual([{ name: "Hardware", count: 1 }, { name: "social", count: 1 }, { name: "merch", count: 0 }]);
  });
  it("Suche zählt mit und findet den Text ohne Auszeichnung", () => {
    const r = filterEntries(list, f({ query: "kabel & dect" }));
    expect(r.shown.map((e) => e.id)).toEqual(["5"]);
    expect(r.types).toContainEqual({ name: "Anfrage", count: 0 });
    expect(entryText(list[4])).toBe("Kabel & Stecker DECT 1234");
  });
});

it("beliebte Kategorien: die größten, dazu alle ausgewählten", () => {
  const all = Array.from({ length: 9 }, (_, i) => ({ name: `k${i}`, count: 9 - i }));
  expect(popularCategories(all, ["k8", "k1"]).map((c) => c.name)).toEqual(["k8", "k0", "k1", "k2", "k3", "k4", "k5"]);
  expect(toggled(["a", "b"], "a")).toEqual(["b"]);
});
