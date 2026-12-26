<script lang="ts">
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { favoritesEnabled, scheduleState } from "$lib/schedule/sync.svelte";
  import { openExternal } from "$lib/hub/web";
  import DetailHeader from "$lib/ui/DetailHeader.svelte";
  import type { C3navPlace } from "$lib/hub/c3nav";
  import { sessionPlaces } from "$lib/hub/places";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import FavoriteButton from "./FavoriteButton.svelte";
  import { hubMeta, roomByName } from "$lib/hub/meta.svelte";
  import { EVENT_KIND, ROOM_RECORDING, ROOM_RECORDING_ICON } from "$lib/hub/labels";
  import { longDate, time } from "./format";
  import { onDestroy } from "svelte";
  import { recordingLink } from "$lib/media/media";

  let { guid }: { guid: string } = $props();

  const s = $derived(scheduleState.schedule?.sessions.find((x) => x.guid === guid));
  const tz = $derived(scheduleState.schedule?.timeZone ?? "Europe/Berlin");
  const room = $derived(s ? (s.roomId ? hubMeta.rooms.find((r) => r.id === s.roomId) : s.room ? roomByName(s.room) : undefined) : undefined);

  // Livestream, solange es läuft (und kurz davor), danach die Aufzeichnung (gleiche GUID auf media.ccc.de)
  let now = $state(Date.now());
  const clock = setInterval(() => (now = Date.now()), 60_000);
  onDestroy(() => clearInterval(clock));
  const live = $derived(!!s && s.recorded !== false && s.startMs - 15 * 60_000 <= now && now < s.endMs);
  const over = $derived(!!s && s.endMs <= now);
  let recording = $state("");
  let place = $state<C3navPlace | null>(null);
  $effect(() => {
    const id = guid;
    recording = "";
    if (over) void recordingLink(id).then((url) => guid === id && (recording = url));
  });
</script>

{#if !s}
  <PageHeader title={t({ de: "Fahrplan", en: "Schedule" })} />
  {#if scheduleState.loading}
    <Spinner label={t({ de: "Fahrplan wird geladen …", en: "Loading schedule …" })} />
  {:else}
    <p class="muted">{t({ de: "Eintrag nicht gefunden.", en: "Entry not found." })}</p>
  {/if}
{:else}
  <DetailHeader
    title={s.title}
    url={s.url}
    about={[`${longDate(s.startMs, tz)}, ${time(s.startMs, tz)}`, s.room || s.location].filter(Boolean).join(" · ")}
    places={sessionPlaces(s, room)}
    stream={live ? { id: s.roomId, name: s.room } : undefined}
    {recording}
    bind:place
  >
    <!-- s prüfen: Die Leiste zeigt den Knopf beim Verlassen der Seite noch einen Moment -->
    {#snippet actions()}{#if s && favoritesEnabled()}<FavoriteButton guid={s.guid} title={s.title} />{/if}{/snippet}
  </DetailHeader>
  <article class="stack">
    {#if s.subtitle}<p class="subtitle">{s.subtitle}</p>{/if}

    <dl class="facts">
      <dt><Icon name="calendar-event" label={t({ de: "Zeit", en: "Time" })} /></dt>
      <dd>{longDate(s.startMs, tz)}, {time(s.startMs, tz)}–{time(s.endMs, tz)} ({s.durationMin} min)</dd>
      <dt><Icon name="geo-alt" label={t({ de: "Ort", en: "Location" })} /></dt>
      <dd>
        {#if room}
          <a href={href("rooms", room.id)}>{room.name}</a>
        {:else}
          {s.room || s.location || t({ de: "ohne Raum", en: "no room" })}
        {/if}
        {#if s.location && s.room}<span class="muted"> · {s.location}</span>{/if}
        {#if place?.subtitle}<span class="muted"> · {place.subtitle}</span>{/if}
      </dd>
      {#if s.recorded !== undefined}
        <dt><Icon name={s.recorded ? "record-circle" : "camera-video-off"} label={t({ de: "Aufzeichnung", en: "Recording" })} /></dt>
        <dd>{s.recorded ? t({ de: "wird aufgezeichnet", en: "will be recorded" }) : t({ de: "wird nicht aufgezeichnet", en: "will not be recorded" })}</dd>
      {:else if room}
        <dt><Icon name={ROOM_RECORDING_ICON[room.recording_state] ?? "question-circle"} label={t({ de: "Aufzeichnung", en: "Recording" })} /></dt>
        <dd>{t(ROOM_RECORDING[room.recording_state] ?? ROOM_RECORDING.unknown)}</dd>
      {/if}
      {#if s.kind}
        <dt><Icon name="people" label={t({ de: "Art", en: "Kind" })} /></dt>
        <dd>{t(EVENT_KIND[s.kind] ?? s.kind)}</dd>
      {/if}
      {#if s.persons.length}
        <dt><Icon name="person" label={t({ de: "Personen", en: "Speakers" })} /></dt>
        <dd>{s.persons.join(", ")}</dd>
      {/if}
      {#if s.track}
        <dt><Icon name="tag" label="Track" /></dt>
        <dd>{s.track}{s.type ? ` · ${s.type}` : ""}</dd>
      {/if}
      {#if s.language}
        <dt><Icon name="translate" label={t({ de: "Sprache", en: "Language" })} /></dt>
        <dd>{s.language.toUpperCase()}</dd>
      {/if}
    </dl>

    {#if s.abstract}<p class="text abstract">{s.abstract}</p>{/if}
    {#if s.description && s.description !== s.abstract}<p class="text">{s.description}</p>{/if}

    {#if s.links.length}
      <h2>{t({ de: "Links", en: "Links" })}</h2>
      <ul class="links">
        {#each s.links as l}
          <li><button class="linkbtn" onclick={() => openExternal(l.url)}><Icon name="box-arrow-up-right" /> {l.title || l.url}</button></li>
        {/each}
      </ul>
    {/if}
  </article>
{/if}

<style>
  .subtitle {
    margin: 0;
    color: var(--c-text-muted);
  }
  .facts {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space-2) var(--space-3);
    margin: 0;
  }
  dt {
    color: var(--c-secondary);
  }
  dd {
    margin: 0;
  }
  .text {
    white-space: pre-wrap;
    margin: 0;
  }
  .abstract {
    font-weight: 700;
  }
  .links {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .linkbtn {
    min-height: 2.75rem;
    background: none;
    border: 0;
    padding: var(--space-1) 0;
    color: var(--c-secondary);
    cursor: pointer;
    text-align: left;
  }
</style>
