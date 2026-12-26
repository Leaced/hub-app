import { afterEach, describe, expect, it, vi } from "vitest";
import { c3navSlugs, explicitLink, findPlace, isC3navUrl } from "./c3nav";

const ID = "7202df07-050c-552f-8318-992f94e40ef0";
const ev = { id: "40c3", c3navBase: "https://40c3.c3nav.de" };

describe("c3navSlugs", () => {
  it("Hub-ID zuerst, dann der Slug in der Schreibweise von c3nav", () => {
    expect(c3navSlugs({ id: ID.toUpperCase(), slug: "Chaos_West", name: "Chaos West" })).toEqual([ID, "chaos-west"]);
  });
  it("offizielle Säle auch ohne Nummer und über den Namen", () => {
    expect(c3navSlugs({ slug: "29-access", name: "access", byName: true })).toEqual(["29-access", "access"]);
    expect(c3navSlugs({ name: "Späti x Komona", byName: true })).toEqual(["spaeti-x-komona"]);
  });
  it("nichts Brauchbares → keine Kennung", () => {
    expect(c3navSlugs({ id: "x", slug: "../a", name: "?" })).toEqual([]);
  });
});

describe("explicitLink", () => {
  it("findet Ortslinks in Links und Texten, nicht die Startseite oder fremde Seiten", () => {
    expect(explicitLink({ links: [{ url: "https://40c3.c3nav.de/" }, { url: "https://40c3.c3nav.de/l/cms/" }] })).toBe("https://40c3.c3nav.de/l/cms/");
    expect(explicitLink({ texts: ["Start: [→ c3nav](https://39c3.c3nav.de/l/c:0:179.55:184.69/)_"] })).toBe("https://39c3.c3nav.de/l/c:0:179.55:184.69/");
    expect(explicitLink({ links: [{ url: "https://evilc3nav.de/l/x/" }], texts: ["http://40c3.c3nav.de/l/x/"] })).toBeNull();
    expect(isC3navUrl("https://40c3.c3nav.de.example.org/l/x")).toBe(false);
  });
});

describe("findPlace", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("nimmt den ersten Ort, den c3nav kennt", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url.split("/by-slug/")[1]);
      return url.includes("/access/")
        ? new Response(JSON.stringify({ slug: "access", title: "access", subtitle: "Hall A4, Level 0" }), { status: 200 })
        : new Response("{}", { status: 404 });
    });
    expect(await findPlace(ev, "de", { slug: "29-access", name: "access", byName: true })).toEqual({
      url: "https://40c3.c3nav.de/l/access/", title: "access", subtitle: "Hall A4, Level 0",
    });
    expect(asked).toEqual(["29-access/", "access/"]);
    expect(await findPlace(ev, "de", { slug: "gibt-es-nicht" })).toBeNull();
    expect(await findPlace({ id: "x" }, "de", { slug: "access" })).toBeNull();
  });
});
