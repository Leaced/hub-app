import { describe, expect, it } from "vitest";
import { linkTarget } from "./wiki";

const ev = { hubBase: "https://events.ccc.de/congress/2026/hub" };
const H = ev.hubBase;

describe("linkTarget", () => {
  it("Hub-Seiten, die es nativ gibt, öffnen die App", () => {
    expect(linkTarget(`${H}/de/assemblies/`, ev)).toEqual({ kind: "app", route: ["assemblies"] });
    expect(linkTarget(`${H}/en/schedule/`, ev)).toEqual({ kind: "app", route: ["schedule"] });
    expect(linkTarget(`${H}/de/events/kind=sos/`, ev)).toEqual({ kind: "app", route: ["schedule", "sos"] });
    expect(linkTarget(`${H}/de/me/`, ev)).toEqual({ kind: "app", route: ["profile"] });
    expect(linkTarget(`${H}/de/user/ada/`, ev)).toEqual({ kind: "app", route: ["users", "ada"] });
    expect(linkTarget(`${H}/de/pm/inbox/`, ev)).toEqual({ kind: "app", route: ["messages"] });
  });
  it("Slugs werden später aufgelöst, UUIDs direkt", () => {
    expect(linkTarget(`${H}/de/assembly/chaos-west/`, ev)).toEqual({ kind: "resolve", type: "assemblies", slug: "chaos-west" });
    const id = "0f7d0b92-1660-4734-bdc2-af95b62001b9";
    expect(linkTarget(`${H}/de/event/${id}/`, ev)).toEqual({ kind: "app", route: ["schedule", "s", id] });
  });
  it("Profile, Badges und Tauschbörsen", () => {
    const id = "0f7d0b92-1660-4734-bdc2-af95b62001b9";
    expect(linkTarget(`${H}/de/profile/ABC12/`, ev)).toEqual({ kind: "app", route: ["users", "profile", "ABC12"] });
    expect(linkTarget(`${H}/de/badge/${id}/`, ev)).toEqual({ kind: "app", route: ["badges", "b", id] });
    expect(linkTarget(`${H}/de/badge/redeem/abc/`, ev)?.kind).toBe("external");
    expect(linkTarget(`${H}/de/badge/${id}/award/`, ev)?.kind).toBe("external");
    expect(linkTarget(`${H}/de/exchanges/`, ev)).toEqual({ kind: "app", route: ["exchanges"] });
    expect(linkTarget(`${H}/de/exchanges/hardware/`, ev)).toEqual({ kind: "app", route: ["exchanges", "hardware"] });
    expect(linkTarget(`${H}/de/exchanges/hardware/entry/7/`, ev)).toEqual({ kind: "app", route: ["exchanges", "hardware", "7"] });
    expect(linkTarget(`${H}/de/exchanges/hardware/entry/7/edit/`, ev)?.kind).toBe("external");
    expect(linkTarget(`${H}/de/exchanges/hardware/new/`, ev)?.kind).toBe("external");
  });
  it("andere Hub-Seiten und Fremdes im Browser", () => {
    expect(linkTarget(`${H}/de/wiki/venue/edit/`, ev)).toEqual({ kind: "external", url: `${H}/de/wiki/venue/edit/` });
    expect(linkTarget(`${H}/de/wiki_/history/`, ev)?.kind).toBe("external");
    expect(linkTarget(`${H}/de/me/manage_badges/`, ev)).toEqual({ kind: "app", route: ["badges", "manage"] });
    expect(linkTarget("https://events.ccc.de/congress/2026/infos/", ev)?.kind).toBe("external");
    expect(linkTarget("https://events.ccc.de/2026/12/18/40c3-lightning-talks/", ev)?.kind).toBe("external");
    expect(linkTarget("https://events.ccc.de/congress/2025/hub/de/assemblies/", ev)?.kind).toBe("external");
    expect(linkTarget("https://example.org/", ev)).toEqual({ kind: "external", url: "https://example.org/" });
    expect(linkTarget("http://events.ccc.de/", ev)?.kind).toBe("external");
    expect(linkTarget("javascript:alert(1)", ev)).toBeNull();
  });
});

describe("linkTarget (Wiki)", () => {
  it("Seiten und Seitenliste öffnen die App", () => {
    expect(linkTarget(`${H}/de/wiki/`, ev)).toEqual({ kind: "app", route: ["wiki"] });
    expect(linkTarget(`${H}/de/wiki/venue/`, ev)).toEqual({ kind: "app", route: ["wiki", "p", "venue"] });
    expect(linkTarget(`${H}/en/wiki/team/plan/`, ev)).toEqual({ kind: "app", route: ["wiki", "p", "team", "plan"] });
    expect(linkTarget(`${H}/de/wiki/list/`, ev)).toEqual({ kind: "app", route: ["wiki", "list"] });
    expect(linkTarget(`${H}/de/wiki/team/list/`, ev)).toEqual({ kind: "app", route: ["wiki", "list", "team"] });
  });
  it("Bearbeiten, Verlauf, Quelltext bleiben im Hub", () => {
    for (const sub of ["edit", "history", "source", "diff"]) {
      expect(linkTarget(`${H}/de/wiki/venue/${sub}/`, ev)?.kind).toBe("external");
      expect(linkTarget(`${H}/de/wiki/team/plan/${sub}/`, ev)?.kind).toBe("external");
    }
  });
});

describe("linkTarget: Adressen des 40C3-Hubs", () => {
  it("beachtet Filter im Query", () => {
    expect(linkTarget(`${H}/de/schedule/?mode=list&favorited=1&kind=all`, ev)).toEqual({ kind: "app", route: ["schedule", "my"] });
    expect(linkTarget(`${H}/de/schedule/?mode=calendar#now`, ev)).toEqual({ kind: "app", route: ["schedule"] });
    expect(linkTarget(`${H}/de/schedule/mode:list/kind:sos/`, ev)).toEqual({ kind: "app", route: ["schedule", "sos"] });
    expect(linkTarget(`${H}/de/schedule/?assembly=cms`, ev)?.kind).toBe("external");
    expect(linkTarget(`${H}/de/events/?kind=sos`, ev)).toEqual({ kind: "app", route: ["schedule", "sos"] });
    expect(linkTarget(`${H}/de/events/`, ev)).toEqual({ kind: "app", route: ["schedule"] });
  });
  it("löst Räume über den Slug auf", () => {
    expect(linkTarget(`${H}/room/access/`, ev)).toEqual({ kind: "resolve", type: "rooms", slug: "access" });
  });
  it("packt die Zwischenseite für externe Links aus, aber nur mit http(s)", () => {
    const sig = "a".repeat(43);
    const via = (url: string) => linkTarget(`${H}/de/dereferrer/abc?url=${encodeURIComponent(url)}:${sig}`, ev);
    expect(via("https://example.org/x")).toEqual({ kind: "external", url: "https://example.org/x" });
    expect(via("javascript:alert(1)")?.kind).toBe("external");
  });
});
