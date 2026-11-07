/**
 * Veranstaltungen, die die App kennt.
 *
 * Neue Veranstaltung = neuer Eintrag hier. Alles andere (API, Links, Standard-Design)
 * leitet sich daraus ab.
 */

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
  /** Design, das standardmäßig für diese Veranstaltung genutzt wird (Theme-ID). */
  defaultTheme: string;
  /** Erster und letzter Tag (ISO-Datum). */
  start: string;
  end: string;
}

export const EVENTS: EventConfig[] = [
  {
    id: "40c3",
    name: "40C3",
    motto: "Model Citizens",
    hubBase: "https://events.ccc.de/congress/2026/hub",
    apiBase: "https://api.events.ccc.de/congress/2026",
    apiV2Prefix: "",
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
    defaultTheme: "39c3",
    start: "2025-12-27",
    end: "2025-12-30",
  },
];

export const DEFAULT_EVENT_ID = "40c3";

export function getEvent(id: string | undefined | null): EventConfig {
  return EVENTS.find((e) => e.id === id) ?? EVENTS.find((e) => e.id === DEFAULT_EVENT_ID)!;
}

/** Alle Hosts, die die eingebaute Webansicht öffnen darf. */
export function allowedHubHosts(): string[] {
  const hosts = new Set<string>();
  for (const e of EVENTS) {
    hosts.add(new URL(e.hubBase).host);
    hosts.add(new URL(e.apiBase).host);
  }
  return [...hosts];
}
