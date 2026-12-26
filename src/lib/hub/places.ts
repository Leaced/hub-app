/** Welche Orte kommen für einen Raum oder Fahrplan-Eintrag in Frage? (für DetailHeader) */
import type { Room } from "$lib/api/types";
import { webLinks } from "./links";
import type { Session } from "$lib/schedule/types";
import type { PlaceHint } from "./c3nav";

export const roomPlace = (r: Room): PlaceHint => ({ id: r.id, slug: r.slug, name: r.name, byName: r.is_official, links: webLinks(r.links) });

/** Eintrag: eigener c3nav-Link, dann der Raum, sonst die Assembly, die ihn veranstaltet */
export function sessionPlaces(s: Session, room: Room | undefined): PlaceHint[] {
  const out: PlaceHint[] = [{ links: s.links, texts: [s.location ?? "", s.abstract, s.description] }];
  if (room) out.push(roomPlace(room));
  else if (s.room) out.push({ name: s.room, byName: true });
  if (s.assemblyId) out.push({ id: s.assemblyId });
  return out;
}
