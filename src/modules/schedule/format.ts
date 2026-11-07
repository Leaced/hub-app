import { settings } from "$lib/core/settings.svelte";

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = settings.lang + tz + JSON.stringify(opts);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(settings.lang === "de" ? "de-DE" : "en-GB", { timeZone: tz, ...opts });
    cache.set(key, f);
  }
  return f;
}

export const time = (ms: number, tz: string) => fmt(tz, { hour: "2-digit", minute: "2-digit" }).format(ms);
export const dayLabel = (ms: number, tz: string) => fmt(tz, { weekday: "short", day: "numeric", month: "numeric" }).format(ms);
export const longDate = (ms: number, tz: string) => fmt(tz, { weekday: "long", day: "numeric", month: "long" }).format(ms);
export const dateTime = (ms: number) =>
  new Intl.DateTimeFormat(settings.lang === "de" ? "de-DE" : "en-GB", { dateStyle: "short", timeStyle: "short" }).format(ms);
