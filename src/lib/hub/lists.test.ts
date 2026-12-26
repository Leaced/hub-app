import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "$lib/api/client";

const db = new Map<string, unknown>();
const api = vi.hoisted(() => ({ listAssemblies: vi.fn(), listProjects: vi.fn(), listBadges: vi.fn(), probeList: vi.fn(), getAssembly: vi.fn(), getProject: vi.fn() }));
vi.mock("$lib/api/hub", () => api);
vi.mock("$lib/storage/idb", () => ({
  idbGet: async (_: string, k: string) => structuredClone(db.get(k)),
  idbSet: async (_: string, k: string, v: unknown) => void db.set(k, structuredClone(v)),
  idbDelete: async (_: string, k: string) => void db.delete(k),
}));
const { CHECK_EVERY_MS, forgetLists, FULL_EVERY_MS, loadAssembly, loadList, unchanged } = await import("./lists");

const a = (id: string, name = id) => ({ id, name, slug: id });
const settle = () => new Promise((r) => setTimeout(r, 5));
let now = 0;

beforeEach(() => {
  db.clear();
  for (const f of Object.values(api)) f.mockReset();
  now = Date.parse("2026-12-27T10:00:00Z");
  vi.spyOn(Date, "now").mockImplementation(() => now);
});

describe("unchanged", () => {
  it("Anzahl und neuester Eintrag müssen passen", () => {
    expect(unchanged([a("1"), a("2")], { total: 2, newest: "2" })).toBe(true);
    expect(unchanged([a("1"), a("2")], { total: 2, newest: null })).toBe(true);
    expect(unchanged([a("1"), a("2")], { total: 3, newest: "2" })).toBe(false);
    expect(unchanged([a("1"), a("2")], { total: 2, newest: "3" })).toBe(false);
  });
});

describe("loadList", () => {
  const first = async () => {
    api.listAssemblies.mockResolvedValueOnce([a("1")]);
    await loadList("assemblies");
  };
  it("lädt einmal ganz und danach erst einmal gar nicht", async () => {
    await first();
    now += CHECK_EVERY_MS;
    expect(await loadList("assemblies")).toEqual([a("1")]);
    await settle();
    expect(api.listAssemblies).toHaveBeenCalledTimes(1);
    expect(api.probeList).not.toHaveBeenCalled();
  });
  it("fragt später nur klein nach, ob etwas neu ist", async () => {
    await first();
    api.probeList.mockResolvedValue({ total: 1, newest: "1" });
    const onUpdate = vi.fn();
    now += CHECK_EVERY_MS + 1;
    await Promise.all([loadList("assemblies", onUpdate), loadList("assemblies", onUpdate)]);
    await settle();
    expect(api.probeList).toHaveBeenCalledTimes(1);
    now += 1000;
    await loadList("assemblies", onUpdate);
    await settle();
    expect(api.probeList).toHaveBeenCalledTimes(1);
    expect(api.listAssemblies).toHaveBeenCalledTimes(1);
    expect(onUpdate).not.toHaveBeenCalled();
  });
  it("holt die Liste neu, wenn etwas dazukam oder sie alt ist, und meldet sie nach", async () => {
    await first();
    api.probeList.mockResolvedValue({ total: 2, newest: "2" });
    api.listAssemblies.mockResolvedValueOnce([a("1"), a("2")]);
    const onUpdate = vi.fn();
    now += CHECK_EVERY_MS + 1;
    expect(await loadList("assemblies", onUpdate)).toEqual([a("1")]);
    await settle();
    expect(onUpdate).toHaveBeenCalledWith([a("1"), a("2")]);
    now += FULL_EVERY_MS;
    api.listAssemblies.mockResolvedValueOnce([a("1", "umbenannt"), a("2")]);
    await loadList("assemblies", onUpdate);
    await settle();
    expect(api.probeList).toHaveBeenCalledTimes(1);
    expect((await loadList("assemblies"))[0].name).toBe("umbenannt");
  });
  it("ohne Netz bleibt der gespeicherte Stand; kann der Hub die kleine Abfrage nicht, kommt alles", async () => {
    await first();
    now += CHECK_EVERY_MS + 1;
    api.probeList.mockRejectedValueOnce(new Error("offline"));
    expect(await loadList("assemblies")).toEqual([a("1")]);
    await settle();
    expect(api.listAssemblies).toHaveBeenCalledTimes(1);
    api.probeList.mockRejectedValueOnce(new ApiError(422, "x"));
    api.listAssemblies.mockResolvedValueOnce([a("9")]);
    await loadList("assemblies");
    await settle();
    expect(await loadList("assemblies")).toEqual([a("9")]);
  });
  it("Erstes Laden ohne Netz ist ein Fehler, danach vergisst Abmelden alles", async () => {
    api.listAssemblies.mockRejectedValueOnce(new Error("offline"));
    await expect(loadList("assemblies")).rejects.toThrow("offline");
    await first();
    await forgetLists([...db.keys()][0].split(":")[0]);
    expect(db.size).toBe(0);
  });
});

describe("loadAssembly", () => {
  it("zeigt sofort den Eintrag der Liste, dann den frischen, und merkt ihn sich", async () => {
    api.listAssemblies.mockResolvedValueOnce([a("1"), a("2")]);
    await loadList("assemblies");
    api.getAssembly.mockResolvedValueOnce(a("1", "neuer Name"));
    const onUpdate = vi.fn();
    expect((await loadAssembly("1", onUpdate)).name).toBe("1");
    await settle();
    expect(onUpdate).toHaveBeenCalledWith(a("1", "neuer Name"));
    expect((await loadList("assemblies")).map((x) => x.name)).toEqual(["neuer Name", "2"]);
  });
  it("ohne gespeicherte Liste kommt er aus dem Hub", async () => {
    api.getAssembly.mockResolvedValueOnce(a("1"));
    expect(await loadAssembly("1")).toEqual(a("1"));
    api.getAssembly.mockRejectedValueOnce(new Error("404"));
    await expect(loadAssembly("2")).rejects.toThrow();
  });
});
