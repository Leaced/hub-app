/**
 * Kontakte einer Assembly und wer ein Projekt organisiert.
 *
 * Die API nennt beides nicht. Wie Wiki und Tauschbörsen liest die App es deshalb aus der Hub-Seite,
 * die auch ohne Anmeldung nur zeigt, wer sich dort öffentlich eingetragen hat
 * (plainui: assembly.html.j2 und projects/detail.html.j2, <dl class="hub-facts">).
 */
import type { EventConfig } from "$lib/config/events";
import { cachedResource } from "$lib/storage/idb";
import { fetchHubDoc } from "./fetch";
import { linkTarget } from "./wiki";

export interface Contact {
  name: string;
  /** Seite der Person in der App, null = keine */
  route: string[] | null;
}

const MAX_AGE_MS = 60 * 60 * 1000;

/** Namen von Personen stehen im Hub in <bdi>, Namen von Assemblies nicht */
export function parseContacts(doc: Document, url: string, ev: Pick<EventConfig, "hubBase">): Contact[] {
  const out: Contact[] = [];
  for (const el of doc.querySelectorAll(".hub-object-head dl.hub-facts dd bdi")) {
    const name = el.textContent?.replace(/\s+/g, " ").trim() ?? "";
    if (!name) continue;
    let route: string[] | null = null;
    const href = el.closest("a")?.getAttribute("href");
    if (href) {
      try {
        const target = linkTarget(new URL(href, url).href, ev);
        if (target?.kind === "app" && target.route[0] === "users") route = target.route;
      } catch {
        /* ohne Link */
      }
    }
    if (!out.some((c) => c.name === name && c.route?.join() === route?.join())) out.push({ name, route });
  }
  return out;
}

/** url: Seite der Assembly oder des Projekts im Hub. Sind sie nicht öffentlich, ist die Liste leer. */
export function loadContacts(ev: EventConfig, url: string, onUpdate?: (v: Contact[]) => void): Promise<Contact[]> {
  const load = async () => {
    const res = await fetchHubDoc(url);
    if (res.status === "http" && res.code !== 404) throw new Error(`HTTP ${res.code}`);
    return "doc" in res ? parseContacts(res.doc, res.url, ev) : [];
  };
  return cachedResource(`${ev.id}:contacts:${url}`, MAX_AGE_MS, load, onUpdate);
}
