/**
 * Verlauf und Scroll-Position: Wer aus einer Liste einen Eintrag öffnet und zurückgeht, landet
 * wieder an derselben Stelle – mit dem Zurück-Pfeil der App genauso wie mit der Android-Geste.
 *
 * Gemerkt wird nicht nur die Höhe, sondern auch der angetippte Link und wo er auf dem
 * Bildschirm stand. Das stimmt auch dann noch, wenn sich die Liste inzwischen geändert hat oder
 * Einträge erst beim Scrollen ihre endgültige Höhe bekommen (content-visibility).
 */
interface Saved {
  y: number;
  /** angetippter Link und sein Abstand zum oberen Bildschirmrand */
  anchor?: { href: string; top: number };
}

const STORE_KEY = "hub-companion-scroll";
const MAX_ENTRIES = 50;
/** So lange wird auf nachladende Listen gewartet */
const WAIT_MS = 8000;

const saved = new Map<string, Saved>();
/** Position im Verlauf dieses Seitenladens (liegt auch in history.state) */
let index = 0;
let clicked: { href: string; top: number } | null = null;
let back = false;

/** Kam man auf die aktuelle Seite durch Zurückgehen? Dann Zustand wiederherstellen statt neu anfangen. */
export const cameBack = (): boolean => back;
/** Gibt es innerhalb der App eine vorige Seite? */
export const canGoBack = (): boolean => index > 0;
/** Die nächste Navigation gilt als Zurückgehen (Zurück-Pfeil ohne Verlauf, z. B. nach einer Hub-Seite) */
let expectBack = false;
export function markBack(): void {
  expectBack = true;
}

function remember(hash: string, target?: string): void {
  saved.delete(hash); // ans Ende rücken
  saved.set(hash, { y: window.scrollY, anchor: clicked && clicked.href === target ? clicked : undefined });
  clicked = null;
  for (const key of saved.keys()) {
    if (saved.size <= MAX_ENTRIES) break;
    saved.delete(key);
  }
}

const entryOf = (state: unknown): number | null => {
  const v = (state as { hc?: unknown } | null)?.hc;
  return typeof v === "number" ? v : null;
};
const stamp = () => history.replaceState({ ...(history.state ?? {}), hc: index }, "");

/** Vom Router bei jedem Seitenwechsel aufgerufen, bevor die neue Seite erscheint. */
export function trackNavigation(from: string, to: string): void {
  remember(from, to);
  const at = entryOf(history.state);
  if (at === null) {
    index++;
    stamp();
    back = expectBack;
  } else {
    back = at < index || expectBack;
    index = at;
  }
  expectBack = false;
}

let stop: AbortController | null = null;

/** Scrollen übernehmen, bis jemand selbst scrollt oder tippt (oder die nächste Übernahme kommt) */
function takeOver(): AbortController {
  stop?.abort();
  const ctrl = (stop = new AbortController());
  for (const type of ["touchstart", "wheel", "keydown", "mousedown"]) {
    window.addEventListener(type, () => ctrl.abort(), { signal: ctrl.signal, passive: true, capture: true });
  }
  return ctrl;
}

/**
 * Element auf diese Höhe des Bildschirms scrollen und kurz dort halten: Einträge bekommen ihre
 * endgültige Höhe erst, wenn sie zu sehen sind (content-visibility).
 */
export function holdAt(find: () => Element | null | undefined, top: number): Promise<void> {
  const ctrl = takeOver();
  return new Promise((done) => {
    let left = 10;
    const step = () => {
      const el = ctrl.signal.aborted ? null : find();
      if (!el || !left--) return done();
      window.scrollBy({ top: el.getBoundingClientRect().top - top, behavior: "instant" });
      requestAnimationFrame(step);
    };
    step();
  });
}

/** Nach dem Wechsel aufrufen (Seite ist aufgebaut). Gibt zurück, ob eine Position wiederhergestellt wird. */
export function restoreScroll(hash: string): boolean {
  stop?.abort();
  const pos = back ? saved.get(hash) : undefined;
  if (!pos) {
    window.scrollTo(0, 0);
    return false;
  }
  const ctrl = takeOver();
  const until = performance.now() + WAIT_MS;
  let calm = 0;
  let focused = false;
  const step = () => {
    if (ctrl.signal.aborted) return;
    const el = pos.anchor && findLink(pos.anchor.href);
    const before = window.scrollY;
    if (el && pos.anchor) {
      window.scrollBy({ top: el.getBoundingClientRect().top - pos.anchor.top, behavior: "instant" });
      // Fokus zurück auf den Eintrag (Tastatur, Screenreader), ohne selbst zu scrollen
      if (!focused) el.focus({ preventScroll: true });
      focused = true;
    } else if (document.documentElement.scrollHeight - window.innerHeight >= pos.y) {
      window.scrollTo({ top: pos.y, behavior: "instant" });
    } else {
      calm = -1; // Liste lädt noch
    }
    calm = Math.abs(window.scrollY - before) < 1 ? calm + 1 : 0;
    // Mit Link reichen wenige ruhige Bilder; ohne ihn könnte die Liste noch nachladen
    if (performance.now() > until || calm > (el ? 5 : 30)) ctrl.abort();
    else requestAnimationFrame(step);
  };
  step();
  return true;
}

function findLink(href: string): HTMLElement | null {
  for (const a of document.querySelectorAll<HTMLElement>("#main a[href]")) {
    if (a.getAttribute("href") === href && !a.closest("[data-own-scroll]")) return a;
  }
  return null;
}

/** Einmal beim Start. restored: Die App kommt von einer Hub-Seite zurück (neu geladen). */
export function initScroll(restored: boolean): void {
  history.scrollRestoration = "manual";
  stamp();
  back = restored;
  try {
    for (const [k, v] of Object.entries(JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "{}") as Record<string, Saved>)) saved.set(k, v);
  } catch {
    /* egal */
  }
  document.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element | null)?.closest?.('#main a[href^="#/"]');
      clicked = a ? { href: a.getAttribute("href")!, top: a.getBoundingClientRect().top } : null;
    },
    { capture: true },
  );
  // Hub-Seiten ersetzen die App in der Webansicht – Positionen für die Rückkehr sichern
  window.addEventListener("pagehide", () => {
    remember(location.hash);
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(saved)));
    } catch {
      /* egal */
    }
  });
}
