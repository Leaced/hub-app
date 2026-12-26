<!--
  Streams nativ: Livestreams der Veranstaltung (streaming.media.ccc.de) und Aufzeichnungen
  (media.ccc.de). Routen:
    #/streams                 Übersicht (live + Aufzeichnungen)
    #/streams/live/<raum>     Livestream eines Raums
    #/streams/rec/<guid>      Aufzeichnung (GUID = Event-ID im Fahrplan/Hub)
-->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { LANGUAGE_NAMES, loadConferenceRecordings, loadLiveConference, loadRecording, playableRecordings, type MediaEvent } from "$lib/media/media";
  import { openExternal } from "$lib/hub/web";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import Player from "./Player.svelte";

  let { params }: { params: string[] } = $props();
  const event = $derived(getEvent(settings.eventId));

  // Livestream: gewählte Variante (Video/Übersetzung/Audio)
  let variantIdx = $state(0);
  // Aufzeichnung: gewählte Datei
  let recIdx = $state(0);
  let query = $state("");

  const minutes = (s: number) => Math.round(s / 60);
  const langName = (l: string) =>
    l
      .split("-")
      .map((x) => (LANGUAGE_NAMES[x] ? t(LANGUAGE_NAMES[x]) : x))
      .join(" + ");

  function filterRec(list: MediaEvent[]): MediaEvent[] {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((e) => `${e.title} ${e.subtitle} ${e.persons.join(" ")}`.toLowerCase().includes(q));
  }
</script>

{#if params[0] === "live" && params[1]}
  {#key params[1]}
    <Async load={() => loadLiveConference(event.id)}>
      {#snippet children(conf)}
        {@const room = conf?.rooms.find((r) => r.slug === params[1])}
        {#if !room}
          <PageHeader title={t({ de: "Livestream", en: "Live stream" })} back={href("streams")} />
          <p class="muted">{t({ de: "Dieser Raum streamt gerade nicht.", en: "This room is not streaming right now." })}</p>
        {:else}
          {@const v = room.variants[Math.min(variantIdx, room.variants.length - 1)]}
          <PageHeader title={room.name} back={href("streams")} />
          <div class="stack">
            <Player src={v.url} format={v.format} kind={v.kind} poster={room.thumb} label={`${room.name} – ${v.display}`} />
            {#if room.current}<p><span class="muted">{t({ de: "Jetzt:", en: "Now:" })}</span> <strong>{room.current}</strong></p>{/if}
            {#if room.next}<p class="small"><span class="muted">{t({ de: "Danach:", en: "Next:" })}</span> {room.next}</p>{/if}
            {#if room.variants.length > 1}
              <div class="chips" role="group" aria-label={t({ de: "Stream-Art", en: "Stream type" })}>
                {#each room.variants as variant, i (variant.slug + i)}
                  <button class="chip" aria-pressed={i === variantIdx} onclick={() => (variantIdx = i)}>
                    <Icon name={variant.kind === "audio" ? "music-note-beamed" : variant.translated ? "translate" : "camera-video"} />
                    {variant.display}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        {/if}
      {/snippet}
    </Async>
  {/key}
{:else if params[0] === "rec" && params[1]}
  {#key params[1]}
    <Async load={() => loadRecording(params[1])}>
      {#snippet children(ev)}
        {#if !ev}
          <PageHeader title={t({ de: "Aufzeichnung", en: "Recording" })} back={href("streams")} />
          <p class="muted">{t({ de: "Dafür gibt es (noch) keine Aufzeichnung.", en: "There is no recording for this (yet)." })}</p>
        {:else}
          {@const files = playableRecordings(ev, settings.lang)}
          {@const f = files[Math.min(recIdx, files.length - 1)]}
          <PageHeader title={ev.title} detail back={href("streams")} />
          <div class="stack">
            {#if f}
              <Player src={f.url} format="file" kind={f.mime.startsWith("audio/") ? "audio" : "video"} poster={ev.poster} label={ev.title} />
            {:else}
              <p class="muted">{t({ de: "Noch keine abspielbare Datei.", en: "No playable file yet." })}</p>
            {/if}
            {#if ev.subtitle}<p>{ev.subtitle}</p>{/if}
            {#if ev.persons.length}<p class="small">{ev.persons.join(", ")}</p>{/if}
            {#if files.length > 1}
              <label class="field">
                <span>{t({ de: "Version", en: "Version" })}</span>
                <select bind:value={recIdx}>
                  {#each files as r, i (`${r.url}:${i}`)}
                    <option value={i}>
                      {langName(r.language)} · {r.mime.replace(/^(video|audio)\//, "").toUpperCase()}{r.hd ? " HD" : ""}
                    </option>
                  {/each}
                </select>
              </label>
            {/if}
            {#if ev.link}
              <div><Button variant="ghost" icon="box-arrow-up-right" onclick={() => openExternal(ev.link)}>media.ccc.de</Button></div>
            {/if}
          </div>
        {/if}
      {/snippet}
    </Async>
  {/key}
{:else}
  <PageHeader title={t({ de: "Streams", en: "Streams" })} />
  <div class="stack">
    <section class="stack" aria-labelledby="live-h">
      <h2 id="live-h">{t({ de: "Live", en: "Live" })}</h2>
      <Async load={() => loadLiveConference(event.id).catch(() => null)} keep="live">
        {#snippet children(conf)}
          {#if conf?.rooms.length}
            <ul class="grid">
              {#each conf.rooms as room, i (`${room.slug}:${i}`)}
                <li>
                  <a class="room" href={href("streams", "live", room.slug)}>
                    {#if room.thumb}<img src={room.thumb} alt="" loading="lazy" />{/if}
                    <strong>{room.name}</strong>
                    {#if room.current}<span class="small">{room.current}</span>{/if}
                  </a>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="muted">{t({ de: "Gerade läuft kein Livestream.", en: "No live stream right now." })}</p>
          {/if}
        {/snippet}
      </Async>
    </section>

    <section class="stack" aria-labelledby="rec-h">
      <h2 id="rec-h">{t({ de: "Aufzeichnungen", en: "Recordings" })}</h2>
      <Async load={() => loadConferenceRecordings(event.id).catch(() => [] as MediaEvent[])} keep="recordings">
        {#snippet children(list)}
          {#if list.length}
            <SearchField bind:value={query} placeholder={t({ de: "Titel, Person …", en: "Title, person …" })} />
            {@const shown = filterRec(list)}
            <p class="small muted">{shown.length} {t({ de: "Aufzeichnungen", en: "recordings" })}</p>
            <ul class="list">
              {#each shown.slice(0, 100) as e (e.guid)}
                <li>
                  <a class="rec" href={href("streams", "rec", e.guid)}>
                    {#if e.thumb}<img src={e.thumb} alt="" loading="lazy" />{/if}
                    <span class="text">
                      <strong>{e.title}</strong>
                      <span class="small muted">{e.persons.join(", ")}{e.duration ? ` · ${minutes(e.duration)} min` : ""}</span>
                    </span>
                  </a>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="muted">{t({ de: "Noch keine Aufzeichnungen auf media.ccc.de.", en: "No recordings on media.ccc.de yet." })}</p>
          {/if}
        {/snippet}
      </Async>
    </section>
  </div>
{/if}

<style>
  h2,
  p {
    margin: 0;
  }
  .grid,
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }
  .grid {
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
  }
  .room,
  .rec {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-2);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    color: var(--c-text);
    text-decoration: none;
  }
  .room img {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
  }
  .rec {
    grid-template-columns: 7rem 1fr;
    align-items: start;
  }
  .rec img {
    width: 7rem;
    aspect-ratio: 16 / 9;
    object-fit: cover;
  }
  .text {
    display: grid;
    gap: 0.125rem;
    min-width: 0;
  }
  strong {
    color: var(--c-text-strong);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    background: var(--c-surface);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .chip[aria-pressed="true"] {
    background: var(--c-primary);
    color: var(--c-on-primary);
    border-color: var(--c-primary);
  }
  .field {
    display: grid;
    gap: var(--space-1);
  }
  select {
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
</style>
