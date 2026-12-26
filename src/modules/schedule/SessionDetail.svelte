<script lang="ts">
  import { t } from "$lib/core/i18n";
  import { href, navigate } from "$lib/core/router.svelte";
  import { favoritesEnabled, scheduleState } from "$lib/schedule/sync.svelte";
  import { openExternal, openHubPage } from "$lib/hub/web";
  import C3navButton from "$lib/ui/C3navButton.svelte";
  import { sessionPlaces } from "$lib/hub/places";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import FavoriteButton from "./FavoriteButton.svelte";
  import { hubMeta, roomByName } from "$lib/hub/meta.svelte";
  import { EVENT_KIND, ROOM_RECORDING, ROOM_RECORDING_ICON } from "$lib/hub/labels";
  import { longDate, time } from "./format";
  import { view } from "./view.svelte";
  import { untrack } from "svelte";
  import { loadLiveConference, loadRecording, roomForSchedule, type LiveRoom } from "$lib/media/media";
  import { getEvent } from "$lib/config/events";
  import { settings } from "$lib/core/settings.svelte";

  let { guid }: { guid: string } = $props();

  /** zurück zur Ansicht, aus der man kam („Mein Fahrplan“ …) */
  const back = $derived(view.from ? href("schedule", ...view.from.split("/")) : view.entry ? href("schedule", view.entry) : href("schedule"));
  const s = $derived(scheduleState.schedule?.sessions.find((x) => x.guid === guid));
  const tz = $derived(scheduleState.schedule?.timeZone ?? "Europe/Berlin");
  const room = $derived(s ? (s.roomId ? hubMeta.rooms.find((r) => r.id === s.roomId) : s.room ? roomByName(s.room) : undefined) : undefined);

  // Aufzeichnung (media.ccc.de, gleiche GUID) bzw. Livestream des Raums, solange es läuft
  let hasRecording = $state(false);
  let liveRoom = $state<LiveRoom | undefined>(undefined);
  const present = $derived(!!s);
  $effect(() => {
    const id = guid;
    if (!present) return;
    untrack(() => {
      hasRecording = false;
      liveRoom = undefined;
      const session = s;
      if (!session) return;
      const now = Date.now();
      if (session.endMs < now) {
        loadRecording(id).then((r) => guid === id && (hasRecording = !!r?.recordings.length));
      } else if (session.startMs - 15 * 60_000 <= now) {
        loadLiveConference(getEvent(settings.eventId).id)
          .then((c) => guid === id && (liveRoom = roomForSchedule(c, session.room)))
          .catch(() => {});
      }
    });
  });

  function open(url: string) {
    try {
      const h = new URL(url).hostname;
      if (h === "ccc.de" || h.endsWith(".ccc.de")) return openHubPage(url);
    } catch {
      return;
    }
    openExternal(url);
  }
</script>

{#if !s}
  <PageHeader title={t({ de: "Fahrplan", en: "Schedule" })} back={back} />
  {#if scheduleState.loading}
    <Spinner label={t({ de: "Fahrplan wird geladen …", en: "Loading schedule …" })} />
  {:else}
    <p class="muted">{t({ de: "Eintrag nicht gefunden.", en: "Entry not found." })}</p>
  {/if}
{:else}
  <PageHeader title={s.title} detail back={back}>
    <!-- s prüfen: Die Leiste zeigt den Knopf beim Verlassen der Seite noch einen Moment -->
    {#snippet actions()}{#if s && favoritesEnabled()}<FavoriteButton guid={s.guid} title={s.title} />{/if}{/snippet}
  </PageHeader>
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

    <C3navButton places={sessionPlaces(s, room)} />

    {#if liveRoom || hasRecording}
      <div class="row">
        {#if liveRoom}
          <Button icon="broadcast" onclick={() => navigate("streams", "live", liveRoom!.slug)}>{t({ de: "Live ansehen", en: "Watch live" })}</Button>
        {/if}
        {#if hasRecording}
          <Button icon="play-circle" onclick={() => navigate("streams", "rec", guid)}>{t({ de: "Aufzeichnung ansehen", en: "Watch recording" })}</Button>
        {/if}
      </div>
    {/if}

    {#if s.abstract}<p class="text abstract">{s.abstract}</p>{/if}
    {#if s.description && s.description !== s.abstract}<p class="text">{s.description}</p>{/if}

    {#if s.links.length}
      <h2>{t({ de: "Links", en: "Links" })}</h2>
      <ul class="links">
        {#each s.links as l}
          <li><button class="linkbtn" onclick={() => open(l.url)}><Icon name="box-arrow-up-right" /> {l.title || l.url}</button></li>
        {/each}
      </ul>
    {/if}

    {#if s.url}
      <div>
        <Button variant="ghost" icon="globe" onclick={() => open(s.url)}>{t({ de: "Im Hub öffnen", en: "Open in Hub" })}</Button>
      </div>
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
