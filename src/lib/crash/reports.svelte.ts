/**
 * Absturz- und Fehlerberichte.
 *
 * Quellen:
 *  - Oberfläche: window "error"/"unhandledrejection" und <svelte:boundary> um jede Seite (App.svelte)
 *  - Rust: Panic-Hook schreibt eine Datei, abgeholt über den Befehl take_crash (src-tauri/src/crash.rs)
 *  - Android: Handler für nicht abgefangene Ausnahmen (CrashReporter.kt), abgeholt über NativeBridge
 *
 * Berichte bleiben auf dem Gerät (localStorage, höchstens MAX). Verschickt wird nichts –
 * man kann sie kopieren oder als GitHub-Issue vorbefüllen. API-Tokens werden vorher entfernt.
 */
import { isTauri, platform } from "$lib/core/platform";
import { settings } from "$lib/core/settings.svelte";
import { nativeAvailable, nativeCall } from "$lib/native/bridge";

export type CrashSource = "js" | "promise" | "page" | "start" | "rust" | "android";

export interface CrashReport {
  id: string;
  at: number;
  source: CrashSource;
  message: string;
  stack: string;
  route: string;
  event: string;
  version: string;
  platform: string;
  seen: boolean;
}

export const ISSUE_URL = "https://github.com/Leaced/hub-app/issues/new";
const LS_KEY = "hub-companion-crashes";
const MAX = 10;
const MAX_STACK = 8000;

export const crashes = $state<{ list: CrashReport[] }>({ list: load() });

function load(): CrashReport[] {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((r) => r && typeof r.message === "string") : [];
  } catch {
    return [];
  }
}

function persist(): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify($state.snapshot(crashes.list)));
  } catch {
    /* Speicher voll/gesperrt */
  }
}

/** Tokens und ähnliches aus dem Text entfernen. */
export function scrub(text: string, secrets: string[] = []): string {
  let out = text;
  for (const s of secrets) if (s && s.length >= 6) out = out.split(s).join("***");
  return out
    .replace(/(Bearer\s+)[^\s"']+/gi, "$1***")
    .replace(/([?&](?:token|access_token|api_key|key)=)[^&\s"']+/gi, "$1***");
}

function secrets(): string[] {
  try {
    return Object.values(settings.apiTokens ?? {});
  } catch {
    return [];
  }
}

let platformName = "web";
void platform().then((p) => (platformName = p));

function describe(err: unknown): { message: string; stack: string } {
  if (err instanceof Error) return { message: `${err.name}: ${err.message}`, stack: err.stack ?? "" };
  if (typeof err === "string") return { message: err, stack: "" };
  try {
    return { message: JSON.stringify(err), stack: "" };
  } catch {
    return { message: String(err), stack: "" };
  }
}

let lastKey = "";
let lastAt = 0;

export function recordCrash(source: CrashSource, err: unknown, extra: Partial<Pick<CrashReport, "stack" | "at">> = {}): CrashReport | null {
  const d = describe(err);
  const key = source + d.message;
  const now = Date.now();
  // Derselbe Fehler in schneller Folge (z. B. in einer Schleife) nur einmal
  if (key === lastKey && now - lastAt < 3000) return null;
  lastKey = key;
  lastAt = now;
  const sec = secrets();
  const report: CrashReport = {
    id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: extra.at ?? now,
    source,
    message: scrub(d.message, sec).slice(0, 1000),
    stack: scrub(extra.stack ?? d.stack, sec).slice(0, MAX_STACK),
    route: typeof location !== "undefined" ? location.hash.replace(/^#/, "").split("?")[0] : "",
    event: settings.eventId,
    version: typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev",
    platform: platformName,
    seen: false,
  };
  crashes.list = [report, ...crashes.list].slice(0, MAX);
  persist();
  return report;
}

let installed = false;

/** Globale Fehler-Handler der Oberfläche (vor dem Start der App aufrufen). */
export function installCrashHandlers(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("error", (e) => {
    // Ladefehler von Bildern o. ä. sind keine Abstürze
    if (!(e instanceof ErrorEvent)) return;
    recordCrash("js", e.error ?? e.message, { stack: e.error?.stack ?? `${e.filename}:${e.lineno}:${e.colno}` });
  });
  window.addEventListener("unhandledrejection", (e) => recordCrash("promise", e.reason));
}

/** Text eines nativen Berichts (time=…\nthread=…\n…) übernehmen. */
export function parseNativeReport(source: "rust" | "android", text: string): { at: number; message: string; stack: string } {
  const lines = text.split("\n");
  let at = Date.now();
  const header: string[] = [];
  while (lines.length && /^(time|thread|android)=/.test(lines[0])) {
    const line = lines.shift()!;
    if (line.startsWith("time=")) {
      const secs = Number(line.slice(5));
      if (Number.isFinite(secs) && secs > 0) at = secs * 1000;
    } else header.push(line);
  }
  const body = lines.join("\n").trim();
  const message = (source === "rust" ? body.split("\n").slice(0, 2).join(" ") : body.split("\n")[0]) || `${source} crash`;
  return { at, message, stack: [...header, body].join("\n") };
}

/** Berichte aus Rust und Android abholen (beim Start). */
export async function collectNativeCrashes(): Promise<void> {
  if (nativeAvailable()) {
    try {
      const text = await nativeCall<string>("takeCrash");
      if (text) {
        const r = parseNativeReport("android", text);
        recordCrash("android", r.message, { stack: r.stack, at: r.at });
      }
    } catch {
      /* ältere App-Version ohne Befehl */
    }
  }
  if (isTauri()) {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const text = await invoke<string | null>("take_crash");
      if (text) {
        const r = parseNativeReport("rust", text);
        recordCrash("rust", r.message, { stack: r.stack, at: r.at });
      }
    } catch {
      /* nichts gespeichert */
    }
  }
}

export const unseenCrashes = (): CrashReport[] => crashes.list.filter((r) => !r.seen);

export function markSeen(): void {
  if (!crashes.list.some((r) => !r.seen)) return;
  crashes.list = crashes.list.map((r) => ({ ...r, seen: true }));
  persist();
}

export function deleteCrash(id: string): void {
  crashes.list = crashes.list.filter((r) => r.id !== id);
  persist();
}

export function clearCrashes(): void {
  crashes.list = [];
  persist();
}

export function reportText(r: CrashReport): string {
  return [
    `Hub Companion ${r.version} (${r.platform})`,
    `Zeit: ${new Date(r.at).toISOString()}`,
    `Quelle: ${r.source}`,
    `Veranstaltung: ${r.event}`,
    `Seite: ${r.route || "-"}`,
    "",
    r.message,
    "",
    r.stack,
  ].join("\n");
}

/** Vorbefülltes GitHub-Issue (Adresslänge begrenzt). */
export function issueUrl(r: CrashReport): string {
  const title = `Absturz: ${r.message}`.slice(0, 120);
  const body = "```\n" + reportText(r).slice(0, 5000) + "\n```\n\nWas habe ich gerade gemacht?\n\n";
  return `${ISSUE_URL}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}
