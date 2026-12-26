/**
 * Netzwerk-Grundlagen an einer Stelle:
 *  - httpFetch: in der App das HTTP-Plugin von Tauri (kein CORS, nur die in
 *    src-tauri/capabilities/default.json erlaubten Domains), im Browser das normale fetch
 *  - Zeitüberschreitung für jede Anfrage – im Congress-WLAN hängen Verbindungen gern,
 *    ohne Abbruch bliebe die Ladeanzeige ewig stehen
 *  - Prüfung der erlaubten Domains
 */
import { isTauri } from "./platform";

/** Zusätzliche Optionen des HTTP-Plugins */
export type HttpInit = RequestInit & { maxRedirections?: number; timeoutMs?: number };
type FetchFn = (input: string, init?: HttpInit) => Promise<Response>;

export const DEFAULT_TIMEOUT_MS = 20_000;

let impl: Promise<FetchFn> | null = null;
function getFetch(): Promise<FetchFn> {
  impl ??= isTauri()
    ? import("@tauri-apps/plugin-http").then((m) => m.fetch as unknown as FetchFn)
    : Promise.resolve(globalThis.fetch.bind(globalThis) as FetchFn);
  return impl;
}

export class TimeoutError extends Error {
  constructor() {
    super("Zeitüberschreitung");
    this.name = "TimeoutError";
  }
}

/**
 * Anfrage samt Auswerten der Antwort innerhalb der Zeitgrenze (timeoutMs, Standard 20 s):
 * `read` liest den Inhalt (res.json(), res.text() …), solange die Uhr noch läuft.
 * Wirft TimeoutError bzw. den Netzwerkfehler.
 */
export async function httpRead<T>(url: string, init: HttpInit, read: (res: Response) => Promise<T> | T): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...rest } = init;
  const f = await getFetch();
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, timeoutMs);
  try {
    return await read(await f(url, { ...rest, signal: ctrl.signal }));
  } catch (e) {
    throw timedOut ? new TimeoutError() : e;
  } finally {
    clearTimeout(timer);
  }
}

/** Nur Status und Kopfzeilen (z. B. HEAD, Weiterleitungs-Prüfung); den Inhalt nicht mehr lesen. */
export const httpFetch = (url: string, init: HttpInit = {}): Promise<Response> => httpRead(url, init, (res) => res);

/** Promise mit Zeitgrenze (für Abläufe aus mehreren Anfragen). */
export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<T>((_, reject) => (timer = setTimeout(() => reject(new TimeoutError()), ms)))]).finally(() => clearTimeout(timer));
}

const under = (host: string, domain: string) => host === domain || host.endsWith("." + domain);

/** Domains der Hub-API und der C3VOC-Dienste (wie das HTTP-Plugin sie erlaubt) */
export const isCccHost = (host: string) => under(host, "ccc.de");

// Außerdem erlaubt das HTTP-Plugin *.c3nav.de/api/ (nur lesen, ohne Konto): prüft, ob c3nav einen
// Ort kennt, bevor die App dorthin verlinkt ($lib/hub/c3nav.ts).

/** Darf in der eingebauten Webansicht laufen (wie navigation.rs: *.ccc.de, *.cccv.de) */
export const isHubWebHost = (host: string) => under(host, "ccc.de") || under(host, "cccv.de");
