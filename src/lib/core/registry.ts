/**
 * Zentrale Liste der Module.
 *
 * Eingebaute Module kommen aus src/modules/index.ts (main.ts registriert sie).
 * Dazu kommen Menüeinträge aus der nachladbaren Konfiguration: Sie können
 * Hub-Webseiten hinzufügen, eingebaute Web-Einträge ersetzen oder ausblenden.
 * Native Seiten lassen sich von außen nicht verändern.
 */
import { remote } from "$lib/config/remote.svelte";
import { webModule, type AppModule } from "./modules";

let builtin: AppModule[] = [];

export function registerModules(mods: AppModule[]): void {
  const ids = new Set<string>();
  for (const m of mods) {
    if (ids.has(m.id)) throw new Error(`Modul-ID doppelt: ${m.id}`);
    ids.add(m.id);
  }
  builtin = [...mods];
}

/** Module für eine Veranstaltung. Reaktiv, wenn in $derived/$effect aufgerufen. */
export function getModules(eventId: string): AppModule[] {
  const out = new Map(builtin.map((m) => [m.id, m]));
  for (const e of remote.config?.menu ?? []) {
    if (e.events?.length && !e.events.includes(eventId)) continue;
    const existing = out.get(e.id);
    if (existing && existing.kind !== "web") continue; // native Seiten/Routen sind nicht von außen änderbar
    if (e.hidden) {
      out.delete(e.id);
      continue;
    }
    out.set(
      e.id,
      webModule({ id: e.id, title: e.title, icon: e.icon, path: e.path, section: e.section, order: e.order, localized: e.localized }),
    );
  }
  return [...out.values()];
}
