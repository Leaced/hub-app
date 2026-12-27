/**
 * HTTP-Client für die Hub-API.
 *
 * In der App laufen Anfragen über das Tauri-HTTP-Plugin (aus Rust heraus), damit
 * CORS keine Rolle spielt. Erlaubte Domains stehen in src-tauri/capabilities/default.json.
 */
import { getEvent } from "$lib/config/events";
import { currentToken, settings } from "$lib/core/settings.svelte";
import { httpRead, readText } from "$lib/core/net";
import type { ApiErrorItem } from "./types";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: ApiErrorItem[] = [],
  ) {
    super(message);
  }
}


export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "OPTIONS";
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  /** Token mitschicken, falls vorhanden (Standard: ja). */
  auth?: boolean;
  /** Anderer Token als der gespeicherte (z. B. zum Prüfen vor dem Speichern). */
  token?: string;
  /** Andere Veranstaltung als die gewählte (z. B. beim Hinzufügen). */
  base?: { apiBase: string; apiV2Prefix: string };
  /** Zeitgrenze für Anfrage und Antwort (Standard: 20 s) */
  timeoutMs?: number;
}

export function v2Url(path: string, query?: RequestOptions["query"], base?: RequestOptions["base"]): string {
  const ev = base ?? getEvent(settings.eventId);
  const url = new URL(ev.apiBase + ev.apiV2Prefix + (path.startsWith("/") ? path : "/" + path));
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  return url.toString();
}

export async function apiV2<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Language": settings.lang,
  };
  const token = opts.token ?? currentToken();
  if (opts.auth !== false && token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let body: string | undefined;
  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }

  const { res, text } = await httpRead(v2Url(path, opts.query, opts.base), { method: opts.method ?? "GET", headers, body, timeoutMs: opts.timeoutMs }, async (res, alive) => ({
    res,
    text: await readText(res, alive),
  }));
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* kein JSON */
  }
  // Überlastet antwortet der Server vor dem Hub mit reinem Text („max connections reached: 40“)
  if (json === null && /max connections|too many/i.test(text.slice(0, 200))) throw new ApiError(503, `HTTP ${res.status}`);
  if (!res.ok) {
    const errors = (json as { errors?: ApiErrorItem[] } | null)?.errors ?? [];
    const msg = errors[0]?.detail || errors[0]?.title || `HTTP ${res.status}`;
    throw new ApiError(res.status, msg, errors);
  }
  return json as T;
}
