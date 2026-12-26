/**
 * Hash-Router: #/<modul>/<rest...>
 *
 * Bewusst simpel. Der Hash überlebt das Neuladen der App, z. B. wenn man aus einer
 * Hub-Seite zurückkommt.
 * Verlauf und Scroll-Position: scroll.ts.
 */
import { trackNavigation } from "./scroll";

export interface Route {
  /** Modul-ID, z. B. "assemblies". Leer = Startseite. */
  module: string;
  /** Restliche Pfadteile, z. B. ["detail", "cc86"]. */
  params: string[];
}

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  return { module: parts[0] ?? "", params: parts.slice(1) };
}

export const route = $state<Route>(parse(location.hash));

/** Adresse der gezeigten Seite (location.hash ist beim Wechsel schon die neue) */
let shown = location.hash;

window.addEventListener("hashchange", () => {
  trackNavigation(shown, location.hash);
  shown = location.hash;
  const r = parse(location.hash);
  route.module = r.module;
  route.params = r.params;
});

export function href(module: string, ...params: string[]): string {
  return "#/" + [module, ...params].map(encodeURIComponent).join("/");
}

export function navigate(module: string, ...params: string[]): void {
  location.hash = href(module, ...params);
}

/** Adresse ersetzen, ohne Verlaufseintrag (z. B. um einen Token aus der Adresse zu entfernen). */
export function replaceRoute(module: string, ...params: string[]): void {
  history.replaceState(history.state, "", href(module, ...params));
  shown = location.hash;
  route.module = module;
  route.params = params;
}

/** Startseite festlegen, bevor die App erscheint (ohne Verlaufseintrag). */
export function startAt(hash: string): void {
  const r = parse(hash);
  replaceRoute(r.module, ...r.params);
}
