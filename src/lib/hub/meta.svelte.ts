/**
 * Stammdaten der Veranstaltung aus dem Hub, offline zwischengespeichert:
 * /conference/ (Name, Daten, Logo), /metanav/ (Dienste mit Grafiken), /rooms/, Tracks.
 */
import { getConference, listMetaNav, listRooms, listTracks } from "$lib/api/hub";
import type { Conference, MetaNavItem, Room, Track } from "$lib/api/types";
import { getEvent } from "$lib/config/events";
import { isTauri } from "$lib/core/platform";
import { cachedResource } from "$lib/storage/idb";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

export const hubMeta = $state<{
  eventId: string;
  conference: Conference | null;
  /** Logo als SVG-Quelltext */
  logoSvg: string | null;
  metanav: MetaNavItem[];
  rooms: Room[];
  tracks: Track[];
}>({ eventId: "", conference: null, logoSvg: null, metanav: [], rooms: [], tracks: [] });

/** SVG-Quelltext als Bild-Adresse. Als <img> eingebunden kann SVG keine Skripte ausführen. */
export function svgDataUrl(svg: string | null | undefined): string {
  return svg ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) : "";
}

async function fetchText(url: string): Promise<string> {
  const f: typeof fetch = isTauri() ? ((await import("@tauri-apps/plugin-http")).fetch as typeof fetch) : fetch;
  const res = await f(url, { headers: { Accept: "image/svg+xml,*/*" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (!text.includes("<svg")) throw new Error("kein SVG");
  return text;
}

export async function loadHubMeta(eventId: string): Promise<void> {
  const id = getEvent(eventId).id;
  if (hubMeta.eventId !== id) {
    Object.assign(hubMeta, { eventId: id, conference: null, logoSvg: null, metanav: [], rooms: [], tracks: [] });
  }
  const set = <K extends keyof typeof hubMeta>(k: K) => (v: (typeof hubMeta)[K]) => {
    if (hubMeta.eventId === id) hubMeta[k] = v;
  };
  const tasks: Promise<unknown>[] = [
    cachedResource(`${id}:conference`, DAY, getConference, set("conference")).then(async (c) => {
      set("conference")(c);
      if (c?.logo) {
        const logo = await cachedResource(`${id}:logo`, DAY, () => fetchText(c.logo!), set("logoSvg"));
        set("logoSvg")(logo);
      }
    }),
    cachedResource(`${id}:metanav`, DAY, listMetaNav, set("metanav")).then(set("metanav")),
    cachedResource(`${id}:rooms`, 6 * HOUR, listRooms, set("rooms")).then(set("rooms")),
    cachedResource(`${id}:tracks`, DAY, listTracks, set("tracks")).then(set("tracks")),
  ];
  await Promise.allSettled(tasks);
}

export function roomByName(name: string): Room | undefined {
  const n = name.trim().toLowerCase();
  return hubMeta.rooms.find((r) => r.name.trim().toLowerCase() === n);
}
