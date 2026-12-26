/**
 * Zieht das Einlöse-Token aus dem Inhalt eines Badge-QR-Codes.
 *
 * Der Hub erzeugt QR-Codes mit URLs wie
 *   https://events.ccc.de/congress/2026/hub/me/redeem_badge/<token>/
 * Varianten mit Sprachpräfix (/de/, /en/) und
 *   .../me/manage_badges/redeem/<token>/
 * werden ebenfalls erkannt. Ein nacktes Token wird direkt akzeptiert.
 */

const TOKEN_RE = /^[A-Za-z0-9_-]{6,128}$/;
const PATH_RE = /\/(?:redeem_badge|manage_badges\/redeem)\/([^/?#]+)\/?/;

/** Hub-Adressen verschiedener Congresse sehen fast gleich aus: Zu welchem gehört der Link? null = unbekannt oder nur ein Code */
export function linkEvent<E extends { hubBase: string }>(input: string, events: E[]): E | null {
  const url = input.trim();
  return events.find((e) => url.startsWith(`${e.hubBase}/`)) ?? null;
}

export function extractRedeemToken(input: string, allowedHosts?: string[]): string | null {
  const text = input.trim();
  if (!text) return null;

  if (/^https?:\/\//i.test(text)) {
    let url: URL;
    try {
      url = new URL(text);
    } catch {
      return null;
    }
    if (url.protocol !== "https:") return null;
    if (allowedHosts && !allowedHosts.includes(url.host)) return null;
    const m = url.pathname.match(PATH_RE);
    if (!m) return null;
    const token = decodeURIComponent(m[1]);
    return TOKEN_RE.test(token) ? token : null;
  }

  return TOKEN_RE.test(text) ? text : null;
}
