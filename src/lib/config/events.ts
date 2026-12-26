/**
 * Veranstaltungen, die die App kennt.
 *
 * Eingebaut sind die Einträge unten. Weitere kommen aus der nachladbaren Konfiguration
 * (config/remote.json im Repo, siehe remote.svelte.ts) und überschreiben eingebaute
 * Einträge mit gleicher ID. Neue Congresse brauchen also kein App-Update.
 * Dazu kommen selbst hinzugefügte Veranstaltungen (custom.svelte.ts); die überschreiben nichts.
 */
import { custom } from "./custom.svelte";
import { remote } from "./remote.svelte";

export interface EventConfig {
  /** Kurzname, z. B. "40c3". Wird intern als Schlüssel benutzt. */
  id: string;
  /** Anzeigename, z. B. "40C3". */
  name: string;
  /** Motto der Veranstaltung. */
  motto?: string;
  /** Basis-URL der Hub-Weboberfläche, ohne abschließenden Slash. */
  hubBase: string;
  /** Basis-URL der Hub-API, ohne abschließenden Slash. */
  apiBase: string;
  /**
   * Pfad-Präfix der API v2 relativ zu apiBase.
   * 39C3 lief unter ".../v2", im aktuellen Hub-Code liegt v2 direkt unter der Wurzel ("").
   */
  apiV2Prefix: string;
  /** Fahrplan im schedule.json-Format (c3voc). Ohne Angabe: <apiBase>/schedule.json */
  scheduleUrl?: string;
  /** Backoffice (Assembly/Projekt/Session anlegen). Ohne Angabe: <hubBase>/backoffice */
  backofficeBase?: string;
  /** Konto-Dienst (Login, API-Tokens). Ohne Angabe: <hubBase> */
  authBase?: string;
  /** Karte und Navigation im Gebäude (c3nav), ohne abschließenden Slash. Ohne Angabe keine Links dorthin. */
  c3navBase?: string;
  /** Design, das standardmäßig für diese Veranstaltung genutzt wird (Theme-ID). */
  defaultTheme: string;
  /** Erster und letzter Tag (ISO-Datum). */
  start: string;
  end: string;
}

export const BUILTIN_EVENTS: EventConfig[] = [
  {
    id: "40c3",
    name: "40C3",
    motto: "Model Citizens",
    hubBase: "https://events.ccc.de/congress/2026/hub",
    apiBase: "https://api.events.ccc.de/congress/2026",
    apiV2Prefix: "",
    c3navBase: "https://40c3.c3nav.de",
    defaultTheme: "40c3",
    start: "2026-12-27",
    end: "2026-12-30",
  },
  {
    id: "39c3",
    name: "39C3",
    motto: "Power Cycles",
    hubBase: "https://events.ccc.de/congress/2025/hub",
    apiBase: "https://api.events.ccc.de/congress/2025",
    apiV2Prefix: "/v2",
    scheduleUrl: "https://fahrplan.events.ccc.de/congress/2025/fahrplan/schedules/schedule.json",
    c3navBase: "https://39c3.c3nav.de",
    defaultTheme: "39c3",
    start: "2025-12-27",
    end: "2025-12-30",
  },
];

export const BUILTIN_DEFAULT_EVENT_ID = "40c3";
/** Einstellungswert für "immer die aktuelle Veranstaltung". */
export const AUTO_EVENT = "auto";

/** Alle Veranstaltungen, neueste zuerst. */
export function getEvents(): EventConfig[] {
  const byId = new Map<string, EventConfig>();
  for (const e of BUILTIN_EVENTS) byId.set(e.id, e);
  for (const e of remote.config?.events ?? []) byId.set(e.id, e);
  for (const e of custom.events) if (!byId.has(e.id)) byId.set(e.id, e);
  return [...byId.values()].sort((a, b) => b.start.localeCompare(a.start));
}

/** Die Veranstaltung, die "Automatisch" bedeutet. */
export function defaultEventId(): string {
  const events = getEvents();
  const wanted = remote.config?.defaultEvent;
  if (wanted && events.some((e) => e.id === wanted)) return wanted;
  return events.some((e) => e.id === BUILTIN_DEFAULT_EVENT_ID) ? BUILTIN_DEFAULT_EVENT_ID : events[0].id;
}

export function getEvent(id: string | undefined | null): EventConfig {
  const events = getEvents();
  const wanted = !id || id === AUTO_EVENT ? defaultEventId() : id;
  return events.find((e) => e.id === wanted) ?? events.find((e) => e.id === defaultEventId())!;
}

/** Alle Hosts der bekannten Veranstaltungen (z. B. für QR-Codes). */
export function allowedHubHosts(): string[] {
  const hosts = new Set<string>();
  for (const e of getEvents()) {
    hosts.add(new URL(e.hubBase).host);
    hosts.add(new URL(e.apiBase).host);
  }
  return [...hosts];
}
