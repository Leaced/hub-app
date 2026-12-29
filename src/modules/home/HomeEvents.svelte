<!--
  Nächste Vorträge der Startseite (Widget hub.schedule): so viele und von der Art, wie der Hub sie zeigt, als
  Karten wie dort (events/components/list.html.j2, .hub-event--small). Die gespeicherte Seite kann älter sein,
  deshalb kommt der Inhalt aus dem Fahrplan auf dem Gerät.
-->
<script lang="ts">
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import { languageNames } from "$lib/hub/languages";
  import { urlSlug } from "$lib/schedule/import";
  import { personRoute, personsByRole } from "$lib/schedule/persons";
  import { favoritesEnabled, scheduleState } from "$lib/schedule/sync.svelte";
  import type { Session } from "$lib/schedule/types";
  import Icon from "$lib/ui/Icon.svelte";
  import FavoriteButton from "../schedule/FavoriteButton.svelte";
  import { dayName, textOn, time } from "../schedule/format";

  let { title, slugs }: { title: string; slugs: string[] } = $props();

  let now = $state(Date.now());
  $effect(() => {
    const clock = setInterval(() => (now = Date.now()), 60_000);
    return () => clearInterval(clock);
  });

  const schedule = $derived(scheduleState.schedule);
  const tz = $derived(schedule?.timeZone ?? "Europe/Berlin");
  const all = $derived(schedule?.sessions ?? []);
  const kinds = $derived.by(() => {
    const listed = new Set(slugs);
    const found = new Set(all.filter((s) => listed.has(urlSlug(s.url))).map((s) => s.kind));
    return found.size ? found : new Set(["official"]);
  });
  const next = $derived(
    all
      .filter((s) => s.endMs > now && kinds.has(s.kind))
      .sort((a, b) => a.startMs - b.startMs)
      .slice(0, slugs.length),
  );

  const duration = (min: number) => (min > 60 ? [`${Math.floor(min / 60)}h`, min % 60 ? `${min % 60}m` : ""].filter(Boolean).join(" ") : `${min}m`);
  const roomId = (s: Session) => s.roomId ?? hubMeta.rooms.find((r) => r.name === s.room)?.id;
  const colors = $derived(new Map([...hubMeta.tracks, ...(schedule?.tracks ?? [])].filter((x) => x.color && CSS.supports("color", x.color)).map((x) => [x.name, x.color!])));
</script>

{#if next.length}
  {#if title}<h2 class="headline">{title}</h2>{/if}
  <ul class="list">
    {#each next as s (s.guid)}
      {@const running = s.startMs <= now}
      {@const color = colors.get(s.track)}
      <li class="card" class:running>
        <div class="date">
          <strong>{time(s.startMs, tz)}</strong>
          <span class="small">{duration(s.durationMin)}</span>
          <span class="small">{dayName(schedule?.days ?? [], s.startMs, tz)}</span>
          {#if running}<span class="sr-only">{t({ de: "läuft gerade", en: "now" })}</span>{/if}
          {#if favoritesEnabled()}<div class="star"><FavoriteButton guid={s.guid} title={s.title} /></div>{/if}
        </div>
        <div class="body">
          <a class="name" href={href("schedule", "s", s.guid)}>{s.title}</a>
          {#if s.room || s.location}
            <span><Icon name="geo-alt-fill" label={t({ de: "Ort", en: "Location" })} /> {#if roomId(s)}<a href={href("rooms", roomId(s)!)}>{s.room}</a>{:else}{s.room || s.location}{/if}</span>
          {/if}
          <span class="facts">
            {#each personsByRole(s).find((g) => g.role === "SPEAKER")?.persons ?? [] as p}
              {@const to = personRoute(p)}
              <span><Icon name="person" /> {#if to}<a href={href(...to)}>{p.name}</a>{:else}{p.name}{/if}</span>
            {/each}
            {#if s.language}<span><Icon name="translate" label={t({ de: "Sprache", en: "Language" })} /> {languageNames(s.language)}</span>{/if}
          </span>
          <ul class="tags">
            {#if s.recorded}
              <li class="tag recorded"><Icon name="camera-video-fill" /> {running ? t({ de: "aufzeichnend", en: "recording" }) : t({ de: "aufgezeichnet", en: "recorded" })}</li>
            {:else if s.recorded === false}
              <li class="tag unrecorded"><Icon name="camera-video-off" /> {t({ de: "nicht aufgezeichnet", en: "not recorded" })}</li>
            {/if}
            {#if s.track}<li class="tag" style:background={color} style:border-color={color} style:color={color && textOn(color)}>{s.track}</li>{/if}
          </ul>
        </div>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .card {
    padding: 0;
    overflow: hidden;
  }
  .running {
    box-shadow: inset 4px 0 0 var(--c-success);
  }
  .date {
    position: relative;
    display: grid;
    padding: var(--space-2) var(--space-4);
    background: var(--c-event-next);
    color: var(--c-on-event-next);
    line-height: 1.3;
  }
  .running .date {
    background: var(--c-event-now);
    color: var(--c-on-event-now);
  }
  .date strong {
    font-size: 1.125rem;
    font-variant-numeric: tabular-nums;
  }
  .star {
    position: absolute;
    top: var(--space-1);
    right: var(--space-1);
  }
  /* Der Kopf hat eine eigene Farbe, der Stern übernimmt dessen Schriftfarbe */
  .star :global(.icon-button) {
    color: inherit;
  }
  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
  }
  .name {
    color: var(--c-text-strong);
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.3;
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
  }
</style>
