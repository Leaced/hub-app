<script lang="ts">
  import type { Session } from "$lib/schedule/types";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import FavoriteButton from "./FavoriteButton.svelte";
  import { favoritesEnabled } from "$lib/schedule/sync.svelte";
  import { EVENT_KIND_SHORT } from "$lib/hub/labels";
  import Icon from "$lib/ui/Icon.svelte";
  import { languageCode, languageCodes } from "$lib/hub/languages";
  import { speakerNames } from "$lib/schedule/persons";
  import { dayLabel, time } from "./format";

  let {
    s,
    tz,
    now,
    color,
    day = false,
    note = "",
  }: {
    s: Session;
    tz: string;
    now: number;
    color?: string;
    /** Tag vor die Uhrzeit */
    day?: boolean;
    /** Zeile unter dem Titel, z. B. die Rolle einer Person */
    note?: string;
  } = $props();
  /** Sprachen der Live-Übersetzung, jede nur einmal */
  const interpreted = $derived([...new Set(s.interpretations?.map((i) => i.language))]);
  const running = $derived(now >= s.startMs && now < s.endMs);
  const past = $derived(now >= s.endMs);
</script>

<li class="entry box" class:past class:running style:border-left-color={color} style:border-left-width={color ? "4px" : undefined}>
  <a class="entry-body" href={href("schedule", "s", s.guid)}>
    <span class="entry-title">{s.title}</span>
    {#if s.subtitle}<span class="subtitle small">{s.subtitle}</span>{/if}
    {#if note}<span class="small note">{note}</span>{/if}
    <span class="meta small muted">
      {day ? `${dayLabel(s.startMs, tz)} ` : ""}{time(s.startMs, tz)}–{time(s.endMs, tz)} · {s.room || s.location || t({ de: "ohne Raum", en: "no room" })}{s.language
        ? ` · ${languageCodes(s.language)}`
        : ""}
      {#if interpreted.length}
        · <Icon name="translate" label={t({ de: "Live-Übersetzung:", en: "Live translation:" })} /> {interpreted.map(languageCode).join(", ")}
      {/if}
      {#if running}<strong class="live">· {t({ de: "läuft", en: "now" })}</strong>{/if}
    </span>
    {#if s.persons.length}<span class="persons small">{speakerNames(s).join(", ")}</span>{/if}
    {#if s.recorded === false && s.kind === "official"}
      <span class="small muted"><Icon name="camera-video-off" /> {t({ de: "nicht aufgezeichnet", en: "not recorded" })}</span>
    {/if}
    {#if s.track || (s.kind && s.kind !== "official")}
      <span class="track small muted">{[s.track, s.kind && s.kind !== "official" ? t(EVENT_KIND_SHORT[s.kind] ?? s.kind) : ""].filter(Boolean).join(" · ")}</span>
    {/if}
  </a>
  {#if favoritesEnabled()}<FavoriteButton guid={s.guid} title={s.title} />{/if}
</li>

<style>
  .note {
    color: var(--c-category);
  }
  .running {
    border-color: var(--c-primary);
  }
  .past {
    opacity: 0.6;
  }
  .meta,
  .track {
    font-family: var(--font-mono);
  }
  .live {
    color: var(--c-primary);
  }
</style>
