/**
 * Streams und Aufzeichnungen des C3VOC.
 *
 * - Livestreams: https://streaming.media.ccc.de/streams/v2.json – alle Konferenzen, die gerade
 *   gestreamt werden, mit Räumen und Stream-Adressen (HLS, WebM, DASH, MP3, Opus). Dieselbe
 *   Quelle nutzt NewPipe.
 * - Aufzeichnungen: https://api.media.ccc.de/public/… – die Event-GUID ist dieselbe wie im
 *   Fahrplan (schedule.json) und im Hub.
 * Beide liegen unter *.ccc.de (HTTP-Plugin erlaubt). Die Videos selbst kommen von
 * cdn.c3voc.de bzw. den Spiegelservern von media.ccc.de (CSP: media-src).
 */
import { isTauri } from "$lib/core/platform";

const STREAMS_URL = "https://streaming.media.ccc.de/streams/v2.json";
const MEDIA_API = "https://api.media.ccc.de/public";
const TIMEOUT_MS = 10_000;

async function getJson<T>(url: string): Promise<T> {
  const f: typeof fetch = isTauri() ? ((await import("@tauri-apps/plugin-http")).fetch as typeof fetch) : fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await f(url, { headers: { Accept: "application/json" }, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const arr = <T = unknown>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

// --- Livestreams -----------------------------------------------------------------------------

export interface StreamVariant {
  /** z. B. "hd-native", "translated", "audio" */
  slug: string;
  display: string;
  kind: "video" | "audio";
  translated: boolean;
  /** HLS bevorzugt, sonst WebM/MP3/Opus */
  url: string;
  format: "hls" | "file";
}

export interface LiveRoom {
  slug: string;
  name: string;
  /** Name im Fahrplan (zum Zuordnen von Sessions) */
  scheduleName: string;
  group: string;
  thumb: string;
  current: string;
  next: string;
  variants: StreamVariant[];
}

export interface LiveConference {
  slug: string;
  name: string;
  live: boolean;
  rooms: LiveRoom[];
}

function variantsOf(room: Record<string, unknown>): StreamVariant[] {
  const out: StreamVariant[] = [];
  for (const raw of arr(room.streams)) {
    const s = obj(raw);
    const urls = obj(s.urls);
    const type = str(s.type);
    const pick = (k: string) => str(obj(urls[k]).url);
    const base = { slug: str(s.slug), display: str(s.display) || str(s.slug), translated: s.isTranslated === true };
    if (type === "video") {
      const hls = pick("hls");
      const webm = pick("webm");
      if (hls) out.push({ ...base, kind: "video", url: hls, format: "hls" });
      else if (webm) out.push({ ...base, kind: "video", url: webm, format: "file" });
    } else if (type === "audio") {
      const url = pick("opus") || pick("mp3");
      if (url) out.push({ ...base, kind: "audio", url, format: "file" });
    }
  }
  return out.filter((v) => v.url.startsWith("https://"));
}

/** Livestreams aus v2.json in ein einfaches Format bringen (wirft nie bei Formatabweichungen). */
export function parseStreams(json: unknown): LiveConference[] {
  return arr(json).map((c0) => {
    const c = obj(c0);
    const rooms: LiveRoom[] = [];
    for (const g0 of arr(c.groups)) {
      const g = obj(g0);
      for (const r0 of arr(g.rooms)) {
        const r = obj(r0);
        const talks = obj(r.talks);
        rooms.push({
          slug: str(r.slug),
          name: str(r.display) || str(r.slug),
          scheduleName: str(r.schedulename) || str(r.display),
          group: str(g.group),
          thumb: str(r.thumb),
          current: str(obj(talks.current).title),
          next: str(obj(talks.next).title),
          variants: variantsOf(r),
        });
      }
    }
    return { slug: str(c.slug), name: str(c.conference) || str(c.slug), live: c.isCurrentlyStreaming === true, rooms: rooms.filter((r) => r.slug && r.variants.length) };
  });
}

export async function loadLiveConference(eventId: string): Promise<LiveConference | null> {
  const all = parseStreams(await getJson<unknown>(STREAMS_URL));
  return all.find((c) => c.slug.toLowerCase() === eventId.toLowerCase()) ?? null;
}

/** Livestream-Raum zu einem Raumnamen aus dem Fahrplan */
export function roomForSchedule(conf: LiveConference | null, roomName: string): LiveRoom | undefined {
  const n = roomName.trim().toLowerCase();
  if (!conf || !n) return undefined;
  return conf.rooms.find((r) => r.scheduleName.toLowerCase() === n || r.name.toLowerCase() === n);
}

// --- Aufzeichnungen (media.ccc.de) -------------------------------------------------------------

export interface Recording {
  url: string;
  mime: string;
  language: string;
  hd: boolean;
  /** Breite in Pixeln, falls bekannt */
  width: number;
}

export interface MediaEvent {
  guid: string;
  title: string;
  subtitle: string;
  persons: string[];
  date: string;
  duration: number;
  thumb: string;
  poster: string;
  link: string;
  recordings: Recording[];
}

function parseEvent(e0: unknown): MediaEvent {
  const e = obj(e0);
  return {
    guid: str(e.guid),
    title: str(e.title),
    subtitle: str(e.subtitle),
    persons: arr(e.persons).filter((p): p is string => typeof p === "string"),
    date: str(e.date) || str(e.release_date),
    duration: typeof e.duration === "number" ? e.duration : 0,
    thumb: str(e.thumb_url),
    poster: str(e.poster_url) || str(e.thumb_url),
    link: str(e.frontend_link),
    recordings: arr(e.recordings)
      .map((r0) => {
        const r = obj(r0);
        return {
          url: str(r.recording_url),
          mime: str(r.mime_type),
          language: str(r.language),
          hd: r.high_quality === true,
          width: typeof r.width === "number" ? r.width : 0,
        };
      })
      .filter((r) => r.url.startsWith("https://")),
  };
}

export async function loadRecording(guid: string): Promise<MediaEvent | null> {
  try {
    return parseEvent(await getJson<unknown>(`${MEDIA_API}/events/${encodeURIComponent(guid)}`));
  } catch {
    return null;
  }
}

/** Alle veröffentlichten Aufzeichnungen einer Konferenz (Kürzel wie auf media.ccc.de, z. B. 39c3). */
export async function loadConferenceRecordings(acronym: string): Promise<MediaEvent[]> {
  const c = obj(await getJson<unknown>(`${MEDIA_API}/conferences/${encodeURIComponent(acronym)}`));
  return arr(c.events)
    .map(parseEvent)
    .filter((e) => e.guid)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Sprachcode der App → media.ccc.de (ISO 639-2) */
const LANG3: Record<string, string> = { de: "deu", en: "eng" };

/**
 * Passende Aufzeichnungen zum Abspielen: Video (MP4 vor WebM, HD zuerst), Originalsprache
 * (mehrsprachig, z. B. "deu-eng") vor Übersetzungen in der App-Sprache, sonst der Rest.
 */
export function playableRecordings(ev: MediaEvent, lang: string): Recording[] {
  const want = LANG3[lang] ?? "eng";
  const score = (r: Recording) =>
    (r.mime === "video/mp4" ? 0 : r.mime === "video/webm" ? 1 : r.mime.startsWith("audio/") ? 4 : 9) * 10 +
    (r.language.includes("-") ? 0 : r.language === want ? 1 : 2) * 2 +
    (r.hd ? 0 : 1);
  return ev.recordings.filter((r) => r.mime.startsWith("video/") || r.mime.startsWith("audio/")).sort((a, b) => score(a) - score(b));
}

export const LANGUAGE_NAMES: Record<string, { de: string; en: string }> = {
  deu: { de: "Deutsch", en: "German" },
  eng: { de: "Englisch", en: "English" },
  fra: { de: "Französisch", en: "French" },
  spa: { de: "Spanisch", en: "Spanish" },
};
