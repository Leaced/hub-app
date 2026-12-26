import type { Session } from "./types";

/**
 * Lightning Talks erkennen: Der Hub hat dafür eine eigene Art, im Fahrplan stehen die Blöcke
 * aber meist als normale Vorträge („Lightning Talks – Tag 2“).
 */
export function isLightning(s: Pick<Session, "kind" | "title" | "track" | "type">): boolean {
  return s.kind === "lightning" || [s.title, s.track, s.type].some((x) => /\blightning[\s-]*talks?\b/i.test(x ?? ""));
}
