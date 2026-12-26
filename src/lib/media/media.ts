/**
 * Links zu Livestreams und Aufzeichnungen des C3VOC. Abgespielt wird dort, nicht in der App.
 *
 * - Livestreams: https://streaming.media.ccc.de/streams/v2.json – alle Konferenzen, die gerade
 *   gestreamt werden, je Raum mit Adresse und Kennung (guid). Quelltext:
 *   https://github.com/voc/streaming-website (view/streams-json-v2.php). Die Raum-Kennung stammt
 *   aus dem Fahrplan des Hubs und ist dort die ID des Raums.
 * - Aufzeichnungen: https://api.media.ccc.de/public/… – die Event-GUID ist dieselbe wie im
 *   Fahrplan (schedule.json) und im Hub.
 */
import { httpRead } from "$lib/core/net";

const STREAMING = "https://streaming.media.ccc.de";
const MEDIA_API = "https://api.media.ccc.de/public";
const TIMEOUT_MS = 10_000;

async function getJson(url: string): Promise<unknown> {
  return httpRead(url, { headers: { Accept: "application/json" }, timeoutMs: TIMEOUT_MS }, async (res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  });
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Nur https-Adressen von media.ccc.de samt Unterdomains, sonst "" */
function mediaUrl(v: unknown): string {
  try {
    const u = new URL(str(v));
    return u.protocol === "https:" && (u.hostname === "media.ccc.de" || u.hostname.endsWith(".media.ccc.de")) ? u.href : "";
  } catch {
    return "";
  }
}

export interface LiveRoom {
  /** ID des Raums im Hub, "" = unbekannt */
  guid: string;
  /** Namen im Fahrplan und auf der Streaming-Seite (normalisiert) */
  names: string[];
  link: string;
}
export interface LiveConference {
  /** Läuft gerade etwas? Vor Beginn und nach dem Ende ist die Konferenz auch gelistet. */
  streaming: boolean;
  rooms: LiveRoom[];
}

/** Konferenz aus v2.json heraussuchen; null = nicht dabei (wirft nie bei Formatabweichungen). */
export function parseLive(json: unknown, eventId: string): LiveConference | null {
  const c = arr(json).map(obj).find((x) => norm(str(x.slug)) === norm(eventId));
  if (!c) return null;
  const rooms = arr(c.groups)
    .flatMap((g) => arr(obj(g).rooms))
    .map((r0): LiveRoom => {
      const r = obj(r0);
      return {
        guid: str(r.guid).toLowerCase(),
        names: [...new Set([str(r.schedulename), str(r.display)].map(norm).filter(Boolean))],
        link: mediaUrl(r.link),
      };
    })
    .filter((r) => r.link);
  return { streaming: c.isCurrentlyStreaming === true, rooms };
}

/**
 * Stream-Adresse zu einem Raum, "" = keiner oder nicht eindeutig.
 * Zuerst über die Raum-ID. Der Name zählt nur, wenn eine der beiden Seiten keine ID kennt,
 * und nur, wenn ihn kein zweiter Raum trägt (ambiguous: im Hub gibt es ihn mehrfach).
 */
export function streamLink(rooms: LiveRoom[], place: { id?: string; name: string; ambiguous?: boolean }): string {
  const id = place.id?.toLowerCase() ?? "";
  const byId = id ? rooms.filter((r) => r.guid === id) : [];
  if (byId.length) return byId.length === 1 ? byId[0].link : "";
  const name = norm(place.name);
  if (!name || place.ambiguous) return "";
  const byName = rooms.filter((r) => r.names.includes(name));
  return byName.length === 1 && !(id && byName[0].guid) ? byName[0].link : "";
}

const LIVE_TTL_MS = 60_000;
let live: { eventId: string; at: number; value: Promise<LiveConference | null> } | null = null;

/** Livestreams der Veranstaltung, kurz gemerkt (jede Detailseite fragt danach). */
export function loadLive(eventId: string): Promise<LiveConference | null> {
  if (live?.eventId === eventId && Date.now() - live.at < LIVE_TTL_MS) return live.value;
  const entry = { eventId, at: Date.now(), value: getJson(`${STREAMING}/streams/v2.json`).then((j) => parseLive(j, eventId)) };
  live = entry;
  entry.value.catch(() => live === entry && (live = null));
  return entry.value;
}

/** Seite der Aufzeichnung auf media.ccc.de, "" = (noch) keine */
export async function recordingLink(guid: string): Promise<string> {
  try {
    const e = obj(await getJson(`${MEDIA_API}/events/${encodeURIComponent(guid)}`));
    return str(e.guid) === guid && arr(e.recordings).length ? mediaUrl(e.frontend_link) : "";
  } catch {
    return "";
  }
}

/** Gibt es schon Aufzeichnungen der Konferenz (Kürzel wie auf media.ccc.de, z. B. 39c3)? */
export async function hasRecordings(acronym: string): Promise<boolean> {
  return arr(obj(await getJson(`${MEDIA_API}/conferences/${encodeURIComponent(acronym)}`)).events).length > 0;
}
