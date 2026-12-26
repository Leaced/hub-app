<!-- Raum des Hubs (Ziel von Links aus Fahrplan, Wiki und Assemblies). Eine Raumliste gibt es im Hub-Menü nicht. -->
<script lang="ts">
  import { untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { settings } from "$lib/core/settings.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { hubMeta, loadHubMeta } from "$lib/hub/meta.svelte";
  import { ROOM_RECORDING, ROOM_RECORDING_ICON, ROOM_TYPE } from "$lib/hub/labels";
  import { openExternal } from "$lib/hub/web";
  import { scheduleState } from "$lib/schedule/sync.svelte";
  import DetailHeader from "$lib/ui/DetailHeader.svelte";
  import { hubLinks } from "$lib/hub/links";
  import type { C3navPlace } from "$lib/hub/c3nav";
  import { roomPlace } from "$lib/hub/places";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SessionItem from "../schedule/SessionItem.svelte";

  let { params }: { params: string[] } = $props();
  const id = $derived(params[0] ?? "");
  let loading = $state(false);
  let place = $state<C3navPlace | null>(null);

  const eventId = $derived(getEvent(settings.eventId).id);
  // Nur laden, wenn für diese Veranstaltung noch nichts geladen wurde
  $effect(() => {
    if (hubMeta.eventId !== eventId || !hubMeta.ready) {
      const ev = eventId;
      untrack(() => {
        loading = true;
        loadHubMeta(ev).finally(() => (loading = false));
      });
    }
  });

  const room = $derived(hubMeta.rooms.find((r) => r.id === id || r.slug === id));
  const now = Date.now();
  const sessions = $derived(
    room ? (scheduleState.schedule?.sessions ?? []).filter((s) => s.roomId === room.id || (!s.roomId && s.room === room.name)) : [],
  );
  const upcoming = $derived(sessions.filter((s) => s.endMs > now));
  const tz = $derived(scheduleState.schedule?.timeZone ?? "Europe/Berlin");
</script>

{#if !room}
  <PageHeader title={t({ de: "Raum", en: "Room" })} />
  {#if loading}
    <Spinner label={t({ de: "Lädt …", en: "Loading …" })} />
  {:else}
    <p class="muted">{t({ de: "Raum nicht gefunden.", en: "Room not found." })}</p>
  {/if}
{:else}
  <DetailHeader
    title={room.name}
    url={hubLinks(getEvent(settings.eventId), settings.lang).room(room.slug)}
    places={[roomPlace(room), ...(room.assembly_id ? [{ id: room.assembly_id }] : [])]}
    stream={{ id: room.id, name: room.name }}
    bind:place
  />
  <div class="stack">
    {#if room.banner_image?.url}<img class="banner" src={room.banner_image.url} alt="" loading="lazy" />{/if}
    <dl class="facts">
      <dt><Icon name="door-open" label={t({ de: "Typ", en: "Type" })} /></dt>
      <dd>{t(ROOM_TYPE[room.room_type] ?? ROOM_TYPE.other)}{room.is_official ? ` · ${t({ de: "offiziell", en: "official" })}` : ""}</dd>
      {#if place?.subtitle}
        <dt><Icon name="geo-alt" label={t({ de: "Ort", en: "Location" })} /></dt>
        <dd>{place.subtitle}</dd>
      {/if}
      {#if room.capacity}
        <dt><Icon name="people" label={t({ de: "Plätze", en: "Capacity" })} /></dt>
        <dd>{room.capacity}</dd>
      {/if}
      <dt><Icon name={ROOM_RECORDING_ICON[room.recording_state] ?? "question-circle"} label={t({ de: "Aufzeichnung", en: "Recording" })} /></dt>
      <dd>{t(ROOM_RECORDING[room.recording_state] ?? ROOM_RECORDING.unknown)}</dd>
      {#if room.assembly_id}
        <dt><Icon name="person-arms-up" label="Assembly" /></dt>
        <dd><a href={href("assemblies", room.assembly_id)}>{t({ de: "Zur Assembly", en: "Go to assembly" })}</a></dd>
      {/if}
    </dl>
    {#if room.description}<p class="text">{pickTranslated(room.description)}</p>{/if}
    {#if room.tags?.length}<p class="small muted">#{room.tags.join(" #")}</p>{/if}
    {#if room.links?.length}
      <ul class="links">
        {#each room.links as l}
          <li><button class="linkbtn" onclick={() => openExternal(l.url)}><Icon name="box-arrow-up-right" /> {l.title || l.url}</button></li>
        {/each}
      </ul>
    {/if}

    <h2>{t({ de: "Nächste Veranstaltungen", en: "Upcoming events" })}</h2>
    {#if upcoming.length}
      <ul class="sessions">
        {#each upcoming.slice(0, 20) as s (s.guid)}<SessionItem {s} {tz} {now} day />{/each}
      </ul>
    {:else}
      <p class="muted">{t({ de: "Keine anstehenden Einträge im Fahrplan.", en: "No upcoming entries in the schedule." })}</p>
    {/if}
  </div>
{/if}

<style>
  .banner {
    width: 100%;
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
  .links,
  .sessions {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }
  .linkbtn {
    min-height: 2.75rem;
    background: none;
    border: 0;
    color: var(--c-secondary);
    cursor: pointer;
    text-align: left;
  }
</style>
