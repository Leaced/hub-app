/** Zentrale Liste der aktiven Module. Wird in main.ts aus src/modules/index.ts befüllt. */
import type { AppModule } from "./modules";

export const registry: AppModule[] = [];

export function registerModules(mods: AppModule[]): void {
  const ids = new Set<string>();
  for (const m of mods) {
    if (ids.has(m.id)) throw new Error(`Modul-ID doppelt: ${m.id}`);
    ids.add(m.id);
  }
  registry.splice(0, registry.length, ...mods);
}
