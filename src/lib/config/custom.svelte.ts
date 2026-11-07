/**
 * Selbst hinzugefügte Veranstaltungen (z. B. Easterhegg, Camp): Hub-Adresse eingeben,
 * die App leitet die API ab und prüft sie über /conference/ (siehe discover.ts).
 *
 * Liegen getrennt von den Einstellungen (eigene Datei), damit events.ts nicht von
 * settings.svelte.ts abhängt (die wiederum events.ts braucht).
 */
import { isTauri } from "$lib/core/platform";
import type { EventConfig } from "./events";

const STORE_FILE = "events.json";
const LS_KEY = "hub-companion-custom-events";

export const custom = $state<{ events: EventConfig[] }>({ events: [] });

type StoreLike = { get<T>(k: string): Promise<T | undefined>; set(k: string, v: unknown): Promise<void>; save(): Promise<void> };
let store: StoreLike | null = null;

function valid(e: unknown): e is EventConfig {
  const x = e as EventConfig;
  return !!x && typeof x.id === "string" && typeof x.hubBase === "string" && typeof x.apiBase === "string" && typeof x.apiV2Prefix === "string";
}

export async function loadCustomEvents(): Promise<void> {
  let list: unknown = [];
  try {
    if (isTauri()) {
      const { load } = await import("@tauri-apps/plugin-store");
      store = (await load(STORE_FILE, { defaults: {}, autoSave: false })) as unknown as StoreLike;
      list = (await store.get<EventConfig[]>("events")) ?? [];
    } else {
      list = JSON.parse(localStorage.getItem(LS_KEY) ?? "[]");
    }
  } catch {
    list = [];
  }
  custom.events = Array.isArray(list) ? list.filter(valid) : [];
}

async function save(): Promise<void> {
  const snapshot = $state.snapshot(custom.events);
  if (store) {
    await store.set("events", snapshot);
    await store.save();
  } else {
    localStorage.setItem(LS_KEY, JSON.stringify(snapshot));
  }
}

export async function addCustomEvent(ev: EventConfig): Promise<void> {
  custom.events = [...custom.events.filter((e) => e.id !== ev.id), ev];
  await save();
}

export async function removeCustomEvent(id: string): Promise<void> {
  custom.events = custom.events.filter((e) => e.id !== id);
  await save();
}

export function isCustomEvent(id: string): boolean {
  return custom.events.some((e) => e.id === id);
}
