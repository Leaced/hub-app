/**
 * Stammdaten der Veranstaltung aus dem Hub, offline zwischengespeichert:
 * /conference/ (Name, Daten, Logo), /metanav/ (Dienste mit Grafiken), /rooms/, Tracks, /languages/.
 */
import { getConference, listLanguages, listMetaNav, listRooms, listTracks } from "$lib/api/hub";
import type { Conference, Language, MetaNavItem, Room, Track } from "$lib/api/types";
import { getEvent } from "$lib/config/events";
import { httpRead } from "$lib/core/net";
import { cachedResource } from "$lib/storage/idb";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

/** Listen sind `$state.raw`: Sie werden nur als Ganzes ersetzt (kein Proxy je Eintrag nötig). */
class HubMeta {
  eventId = $state("");
  conference = $state.raw<Conference | null>(null);
  /** Logo als SVG-Quelltext */
  logoSvg = $state<string | null>(null);
  metanav = $state.raw<MetaNavItem[]>([]);
  rooms = $state.raw<Room[]>([]);
  tracks = $state.raw<Track[]>([]);
  languages = $state.raw<Language[]>([]);
  /** Erster Ladevorgang für eventId abgeschlossen (auch wenn Listen leer sind) */
  ready = $state(false);
}
export const hubMeta = new HubMeta();

/** Laufende Ladevorgänge je Veranstaltung – mehrere Aufrufer teilen sich einen. */
const inflight = new Map<string, Promise<void>>();

/**
 * SVG-Quelltext als Bild-Adresse. Als <img> eingebunden kann SVG keine Skripte ausführen.
 *
 * Der Hub bettet das Logo direkt ins HTML ein (components/logo.html.j2), dort erben
 * `currentColor` und CSS-Variablen die Farben der Seite. Als Bild geht das nicht –
 * deshalb werden sie hier durch die Textfarbe des Designs ersetzt (sonst bleibt das
 * Logo schwarz auf schwarz unsichtbar).
 */
export function svgDataUrl(svg: string | null | undefined, color?: string): string {
  if (!svg) return "";
  let src = svg;
  if (color) {
    src = src
      .replace(/currentColor/gi, color)
      .replace(/var\(\s*--[\w-]+\s*(?:,\s*([^()]+?))?\s*\)/g, (_m, fallback?: string) => fallback?.trim() || color);
  }
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src);
}

/** Textfarbe des aktiven Designs (für svgDataUrl). */
export function themeTextColor(): string {
  if (typeof document === "undefined") return "#ffffff";
  const v = getComputedStyle(document.documentElement).getPropertyValue("--c-text-strong").trim();
  return v || "#ffffff";
}

/**
 * Mögliche Adressen des Logos: Angabe aus /conference/ (absolut oder relativ zum Hub),
 * sonst <hub>/logo.svg (plainui-no-i18n:logo im Hub-Code). Ältere Hub-Versionen
 * liefern das Feld logo noch nicht.
 */
export function logoUrls(hubBase: string, logo: string | null | undefined): string[] {
  const urls: string[] = [];
  if (logo) {
    try {
      urls.push(new URL(logo, hubBase + "/").href);
    } catch {
      /* ungültig */
    }
  }
  urls.push(`${hubBase}/logo.svg`);
  return [...new Set(urls)].filter((u) => u.startsWith("https://"));
}

async function fetchText(url: string): Promise<string> {
  const text = await httpRead(url, { headers: { Accept: "image/svg+xml,*/*" } }, (res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  });
  const start = text.indexOf("<svg");
  if (start < 0 || !text.includes("</svg>")) throw new Error("kein SVG");
  // Der Hub liefert das Logo als text/html; nur den SVG-Teil übernehmen.
  return text.slice(start, text.lastIndexOf("</svg>") + 6);
}

async function fetchLogo(urls: string[]): Promise<string> {
  let last: unknown = new Error("keine Logo-Adresse");
  for (const u of urls) {
    try {
      return await fetchText(u);
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

export function loadHubMeta(eventId: string): Promise<void> {
  const id = getEvent(eventId).id;
  let p = inflight.get(id);
  if (!p) {
    p = doLoad(id).finally(() => inflight.delete(id));
    inflight.set(id, p);
  }
  return p;
}

async function doLoad(eventId: string): Promise<void> {
  const ev = getEvent(eventId);
  const id = ev.id;
  if (hubMeta.eventId !== id) {
    Object.assign(hubMeta, { eventId: id, conference: null, logoSvg: null, metanav: [], rooms: [], tracks: [], languages: [], ready: false });
  }
  const set = <K extends keyof typeof hubMeta>(k: K) => (v: (typeof hubMeta)[K]) => {
    if (hubMeta.eventId === id) hubMeta[k] = v;
  };
  const tasks: Promise<unknown>[] = [
    cachedResource(`${id}:conference`, DAY, getConference, set("conference"))
      .then(set("conference"))
      .catch(() => null)
      .finally(async () => {
        // Logo unabhängig davon laden, ob /conference/ geklappt hat (Rückfall: <hub>/logo.svg)
        const urls = logoUrls(ev.hubBase, hubMeta.eventId === id ? hubMeta.conference?.logo : null);
        try {
          set("logoSvg")(await cachedResource(`${id}:logo-v2`, DAY, () => fetchLogo(urls), set("logoSvg")));
        } catch {
          /* kein Logo → Name wird angezeigt */
        }
      }),
    cachedResource(`${id}:metanav`, DAY, listMetaNav, set("metanav")).then(set("metanav")),
    cachedResource(`${id}:rooms`, 6 * HOUR, listRooms, set("rooms")).then(set("rooms")),
    cachedResource(`${id}:tracks`, DAY, listTracks, set("tracks")).then(set("tracks")),
    cachedResource(`${id}:languages`, DAY, listLanguages, set("languages")).then(set("languages")),
  ];
  await Promise.allSettled(tasks);
  if (hubMeta.eventId === id) hubMeta.ready = true;
}

export function roomByName(name: string): Room | undefined {
  const n = name.trim().toLowerCase();
  return hubMeta.rooms.find((r) => r.name.trim().toLowerCase() === n);
}
