import { t } from "$lib/core/i18n";
import { settings } from "$lib/core/settings.svelte";
import type { ScheduleDay } from "$lib/schedule/types";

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
/** „So 27“ – kurz für die Tagesauswahl */
export const shortDay = (ms: number, tz: string) => `${fmt(tz, { weekday: "short" }).format(ms).replace(".", "")} ${fmt(tz, { day: "numeric" }).format(ms).replace(".", "")}`;
export const longDate = (ms: number, tz: string) => fmt(tz, { weekday: "long", day: "numeric", month: "long" }).format(ms);

/** „Tag 1“ wie im Hub; außerhalb der Congress-Tage das Datum */
export function dayName(days: ScheduleDay[], ms: number, tz: string): string {
  const i = days.findIndex((d) => ms >= d.startMs && ms < d.endMs);
  return i < 0 ? dayLabel(ms, tz) : `${t({ de: "Tag", en: "Day" })} ${i + 1}`;
}

/** „de, en“ → „Deutsch, Englisch“ */
export function languageNames(tags: string): string {
  const names = new Intl.DisplayNames([settings.lang], { type: "language" });
  const one = (tag: string) => {
    try {
      return names.of(tag) ?? tag;
    } catch {
      return tag; // kein gültiges Kürzel
    }
  };
  return tags.split(/[,/]/).map((x) => x.trim()).filter(Boolean).map(one).join(", ");
}

/** Schwarz oder Weiß – was auf dieser Farbe (#rrggbb) besser zu lesen ist */
export function textOn(color: string): string {
  const hex = color.match(/^#([0-9a-f]{6}|[0-9a-f]{3})$/i)?.[1];
  if (!hex) return "#000";
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000" : "#fff";
}
