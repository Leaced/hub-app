/**
 * Kanal zur Android-Seite (window.hubCompanionNative, siehe NativeBridge.kt).
 * Nur in App-Seiten vorhanden – Hub-Webseiten bekommen ihn nicht.
 */
interface NativePort {
  postMessage(msg: string): void;
  onmessage: ((e: { data: string }) => void) | null;
}

function port(): NativePort | null {
  const p = (window as unknown as { hubCompanionNative?: NativePort }).hubCompanionNative;
  return p && typeof p.postMessage === "function" ? p : null;
}

export const nativeAvailable = (): boolean => port() !== null;

let nextId = 1;
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

function ensureListener(p: NativePort) {
  if (p.onmessage) return;
  p.onmessage = (e) => {
    try {
      const res = JSON.parse(e.data) as { id: number; ok: boolean; value?: unknown; error?: string };
      const h = pending.get(res.id);
      if (!h) return;
      pending.delete(res.id);
      if (res.ok) h.resolve(res.value);
      else h.reject(new Error(res.error ?? "native error"));
    } catch {
      /* ignorieren */
    }
  };
}

export function nativeCall<T = unknown>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  const p = port();
  if (!p) return Promise.reject(new Error("keine native Schnittstelle"));
  ensureListener(p);
  const id = nextId++;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    p.postMessage(JSON.stringify({ id, cmd, ...args }));
    setTimeout(() => {
      if (pending.delete(id)) reject(new Error("Zeitüberschreitung"));
    }, 5000);
  });
}

type StateKey = "watch" | "messages" | "snapshot";

export async function nativeGet<T>(key: StateKey): Promise<T | null> {
  const raw = await nativeCall<string>("get", { key });
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function nativeSet(key: StateKey, value: unknown): Promise<void> {
  await nativeCall("set", { key, value: JSON.stringify(value) });
}

export interface NativeStatus {
  intervalMinutes: number;
  lastRun: number;
  lastResult: string;
  exactAlarms: boolean;
  /** Öffnen Badge-Links die App? ask = Android fragt selbst nach (siehe BadgeLink.kt) */
  badgeLinks: "on" | "off" | "ask";
}

export async function nativeStatus(): Promise<NativeStatus | null> {
  if (!nativeAvailable()) return null;
  try {
    return JSON.parse(await nativeCall<string>("status")) as NativeStatus;
  } catch {
    return null;
  }
}
