<script lang="ts">
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { favoritesEnabled, scheduleState } from "$lib/schedule/sync.svelte";
  import DetailHeader from "$lib/ui/DetailHeader.svelte";
  import type { C3navPlace } from "$lib/hub/c3nav";
  import { sessionPlaces } from "$lib/hub/places";
  import Icon from "$lib/ui/Icon.svelte";
  import LinkList from "$lib/ui/LinkList.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import TagList from "$lib/ui/TagList.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import FavoriteButton from "./FavoriteButton.svelte";
  import { hubMeta, roomByName } from "$lib/hub/meta.svelte";
  import { EVENT_KIND, INTERPRETATION, PERSON_ROLE } from "$lib/hub/labels";
  import { languageName, languageNames } from "$lib/hub/languages";
  import { personRoute, personsByRole } from "$lib/schedule/persons";
  import { dayName, longDate, textOn, time } from "./format";
  import { onDestroy } from "svelte";
  import { recordingLink } from "$lib/media/media";

  let { guid, trackColor }: { guid: string; trackColor: (name: string) => string | undefined } = $props();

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

    <!-- Aufbau wie im Hub (events/detail.html.j2) -->
    <p class="when">
      <span class="muted">{dayName(scheduleState.schedule?.days ?? [], s.startMs, tz)}</span>
      <strong>{time(s.startMs, tz)}–{time(s.endMs, tz)}</strong>
      <span class="place">
        <Icon name="geo-alt" label={t({ de: "Ort", en: "Location" })} />
        <span>
          {#if room}
            <a href={href("rooms", room.id)}>{room.name}</a>
          {:else}
            {s.room || s.location || t({ de: "ohne Raum", en: "no room" })}
          {/if}
          {#if s.location && s.room}<span class="small muted"> · {s.location}</span>{/if}
          {#if place?.subtitle}<span class="small muted"> · {place.subtitle}</span>{/if}
        </span>
      </span>
    </p>
    {#if s.language}
      <p><Icon name="translate" label={t({ de: "Sprache", en: "Language" })} /> {languageNames(s.language)}</p>
    {/if}
    {#if s.interpretations?.length}
      <div class="group">
        <span class="muted" id="ev-interpretations">{t({ de: "Live-Übersetzung", en: "Live translation" })}</span>
        <ul class="tags" aria-labelledby="ev-interpretations">
          {#each s.interpretations as i}
            {@const type = INTERPRETATION[i.type]}
            <li class="tag"><Icon name={type.icon} label={t(type.label)} /> {languageName(i.language)}</li>
          {/each}
        </ul>
      </div>
    {/if}
    {#each personsByRole(s) as g (g.role)}
      <div class="group persons">
        <span class="muted" id="ev-{g.role}">{t(PERSON_ROLE[g.role].group)}</span>
        <ul aria-labelledby="ev-{g.role}">
          {#each g.persons as p}
            {@const to = personRoute(p)}
            <li>{#if to}<a href={href(...to)}>{p.name}</a>{:else}{p.name}{/if}{#if p.title}<span class="small muted">{" "}({p.title})</span>{/if}</li>
          {/each}
        </ul>
      </div>
    {/each}
    <ul class="tags">
      {#if s.recorded !== undefined}
        <li class="tag" class:recorded={s.recorded} class:unrecorded={!s.recorded}>
          <Icon name={s.recorded ? "camera-video-fill" : "camera-video-off"} />
          {s.recorded ? t({ de: "aufgezeichnet", en: "recorded" }) : t({ de: "nicht aufgezeichnet", en: "not recorded" })}
        </li>
      {/if}
      {#if s.kind && EVENT_KIND[s.kind]}
        {@const kind = EVENT_KIND[s.kind]}
        <li>
          {#if s.assemblyId && s.kind === "assembly"}
            <a class="tag" href={href("assemblies", s.assemblyId)}><Icon name={kind.icon} /> {t(kind.label)}</a>
          {:else}
            <span class="tag"><Icon name={kind.icon} /> {t(kind.label)}</span>
          {/if}
        </li>
      {/if}
      {#if s.track}
        {@const color = trackColor(s.track)}
        <li class="tag" style:background={color} style:border-color={color} style:color={color && textOn(color)}>{s.track}</li>
      {/if}
    </ul>

    <TagList tags={s.tags} />

    {#if s.abstract}<p class="text">{s.abstract}</p>{/if}
    {#if s.description && s.description !== s.abstract}<p class="text">{s.description}</p>{/if}

    {#if s.links.length}
      <h2 class="headline">{t({ de: "Links", en: "Links" })}</h2>
      <LinkList links={s.links} />
    {/if}
  </article>
{/if}

<style>
  .subtitle {
    margin: 0;
    color: var(--c-text-muted);
  }
  p,
  ul {
    margin: 0;
  }
  ul {
    padding: 0;
    list-style: none;
  }
  .when {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-1) var(--space-3);
    font-size: 1.1rem;
  }
  .place {
    display: flex;
    align-items: baseline;
    gap: var(--space-1);
  }
  .group {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-3);
  }
  .group ul {
    flex: 1 1 12rem; /* bei großer Schrift unter die Bezeichnung */
    min-width: 0;
  }
  .persons li {
    display: inline;
  }
  .persons li + li::before {
    content: ", ";
  }
  /* mehr Fläche zum Antippen, ohne die Zeilen auseinanderzuziehen */
  .persons a,
  .place a {
    padding-block: 0.4rem;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .tag {
    min-width: 0;
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    padding: 0.1rem var(--space-2);
    background: var(--c-tag);
    border: 1px solid var(--c-tag-border);
    border-radius: var(--radius);
    color: var(--c-text);
    font-size: var(--fs-small);
  }
  .recorded {
    background: var(--c-success);
    border-color: var(--c-success);
    color: var(--c-on-success);
  }
  .unrecorded {
    background: none;
    border-color: var(--c-danger);
    color: var(--c-danger);
  }
  .text {
    white-space: pre-wrap;
    margin: 0;
  }
</style>
