import { describe, expect, it } from "vitest";
import { parseRemoteConfig, safeHttpsCccUrl } from "./remote.svelte";
import fileConfig from "../../../config/remote.json";

const ev = {
  id: "41c3",
  name: "41C3",
  hubBase: "https://events.ccc.de/congress/2027/hub/",
  apiBase: "https://api.events.ccc.de/congress/2027",
  start: "2027-12-27",
  end: "2027-12-30",
};

describe("parseRemoteConfig", () => {
  it("akzeptiert die Datei im Repo", () => {
    const cfg = parseRemoteConfig(fileConfig);
    expect(cfg?.events.map((e) => e.id)).toEqual(["40c3", "39c3"]);
    expect(cfg?.menu[0].id).toBe("search");
  });

  it("übernimmt gültige Veranstaltungen und normalisiert URLs", () => {
    const cfg = parseRemoteConfig({ version: 1, events: [ev], menu: [] })!;
    expect(cfg.events[0].hubBase).toBe("https://events.ccc.de/congress/2027/hub");
    expect(cfg.events[0].defaultTheme).toBe("hub-dark");
  });

  it("verwirft fremde Domains, http und kaputte Daten", () => {
    const bad = [
      { ...ev, hubBase: "https://evil.example/hub" },
      { ...ev, apiBase: "http://api.events.ccc.de/x" },
      { ...ev, hubBase: "https://ccc.de.evil.org/" },
      { ...ev, start: "morgen" },
      { ...ev, id: "Böse ID" },
    ];
    expect(parseRemoteConfig({ version: 1, events: bad, menu: [] })!.events).toEqual([]);
  });

  it("verwirft Menüpfade, die aus dem Hub herausführen", () => {
    const base = { title: { de: "x", en: "x" }, icon: "star" };
    const menu = [
      { ...base, id: "a", path: "https://evil.example/" },
      { ...base, id: "b", path: "//evil.example/" },
      { ...base, id: "c", path: "../../admin/" },
      { ...base, id: "d", path: "javascript:alert(1)" },
      { ...base, id: "ok", path: "/map/" },
    ];
    const cfg = parseRemoteConfig({ version: 1, events: [], menu })!;
    expect(cfg.menu.map((m) => m.id)).toEqual(["ok"]);
    expect(cfg.menu[0].path).toBe("map/");
  });

  it("lehnt falsche Versionen ab", () => {
    expect(parseRemoteConfig({ version: 2, events: [], menu: [] })).toBeNull();
    expect(parseRemoteConfig(null)).toBeNull();
  });

  it("safeHttpsCccUrl", () => {
    expect(safeHttpsCccUrl("https://ccc.de")).toBe("https://ccc.de");
    expect(safeHttpsCccUrl("https://user:pw@events.ccc.de/")).toBeNull();
  });
});
