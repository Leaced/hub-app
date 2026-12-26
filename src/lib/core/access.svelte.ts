/**
 * Gültigkeit des API-Tokens: vor dem Ablauf warnen und merken, wenn der Hub ihn nicht mehr kennt
 * (abgelaufen oder im Hub gelöscht). Das Ablaufdatum liegt im Offline-Speicher, damit die Warnung
 * auch ohne Netz kommt.
 */
import { ApiError } from "$lib/api/client";
import { getMe } from "$lib/api/hub";
import { getEvent } from "$lib/config/events";
import { idbGet, idbSet } from "$lib/storage/idb";
import { currentToken, settings } from "./settings.svelte";

const DAY = 24 * 60 * 60 * 1000;
export const WARN_BEFORE_MS = 7 * DAY;
/** Beim Öffnen und Zurückkehren höchstens so oft beim Hub nachfragen */
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

export type AccessStatus = "ok" | "expiring" | "expired";

interface Stored {
  at: number;
  /** 0 = unbekannt */
  validUntil: number;
  /** Der Hub hat den Token abgelehnt */
  rejected: boolean;
  /** Hinweis zuletzt weggetippt (kommt nach einem Tag wieder) */
  dismissedAt?: number;
  /** gilt nur für diesen Token (Ende reicht zum Vergleichen, ganz steht er nur in den Einstellungen) */
  token: string;
}

export const access = $state<{ status: AccessStatus; validUntil: number; dismissed: boolean }>({ status: "ok", validUntil: 0, dismissed: false });

export function accessStatus(v: Pick<Stored, "validUntil" | "rejected">, now: number): AccessStatus {
  if (v.rejected || (v.validUntil && v.validUntil <= now)) return "expired";
  return v.validUntil && v.validUntil - now <= WARN_BEFORE_MS ? "expiring" : "ok";
}

const keyOf = () => `${getEvent(settings.eventId).id}:access`;
const mark = (token: string) => token.slice(-6);

let stored: Stored | undefined;
function apply(v: Stored | undefined, now: number): void {
  stored = v;
  access.status = v ? accessStatus(v, now) : "ok";
  access.validUntil = v?.validUntil ?? 0;
  access.dismissed = !!v?.dismissedAt && now - v.dismissedAt < DAY;
}

/** Wirft nie. force: auch dann nachfragen, wenn es erst vor Kurzem war (neuer Token) */
export async function checkAccess(force = false): Promise<void> {
  const token = currentToken();
  const key = keyOf();
  const still = () => currentToken() === token && keyOf() === key;
  if (!token) return apply(undefined, Date.now());
  let old = await idbGet<Stored>("cache", key).catch(() => undefined);
  if (old?.token !== mark(token)) old = undefined;
  if (!still()) return;
  apply(old, Date.now());
  if (old && !force && Date.now() - old.at < CHECK_EVERY_MS) return;
  let next: Stored;
  try {
    const until = Date.parse((await getMe()).token?.valid_until ?? "");
    next = { at: Date.now(), validUntil: Number.isFinite(until) ? until : 0, rejected: false, dismissedAt: old?.dismissedAt, token: mark(token) };
  } catch (e) {
    // Nur eine klare Absage zählt, kein Netz oder Störung nicht
    if (!(e instanceof ApiError && e.status === 401)) return;
    next = { at: Date.now(), validUntil: old?.validUntil ?? 0, rejected: true, dismissedAt: old?.rejected ? old.dismissedAt : undefined, token: mark(token) };
  }
  if (!still()) return;
  apply(next, Date.now());
  await idbSet("cache", key, next).catch(() => {});
}

export function dismissAccess(): void {
  access.dismissed = true;
  if (stored) void idbSet("cache", keyOf(), { ...stored, dismissedAt: Date.now() }).catch(() => {});
}
