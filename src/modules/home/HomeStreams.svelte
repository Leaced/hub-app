<!--
  Livestreams der Startseite wie im Hub (index.html.j2): Bild, was gerade läuft, Raum. Das Bild ist ein Link:
  Abgespielt wird auf streaming.media.ccc.de.
-->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import { openExternal } from "$lib/hub/web";
  import { findStream, loadLive, type LiveConference } from "$lib/media/media";
  import { scheduleState } from "$lib/schedule/sync.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import { time } from "../schedule/format";

  let { rooms }: { rooms: { slug: string; name: string }[] } = $props();
  const eventId = $derived(getEvent(settings.eventId).id);

  let conf = $state.raw<LiveConference | null>(null);
  let now = $state(Date.now());
  /** Die Adresse des Bilds bleibt gleich, der Inhalt nicht: je Besuch der Seite neu laden */
  const visit = Date.now();
  $effect(() => {
    const id = eventId;
    conf = null;
    loadLive(id).then(
      (c) => id === eventId && (conf = c),
      () => {},
    );
    const clock = setInterval(() => (now = Date.now()), 60_000);
    return () => clearInterval(clock);
  });

  const streams = $derived(
    rooms.map(({ slug, name }) => {
      const room = hubMeta.rooms.find((r) => r.slug === slug);
      const sessions = (scheduleState.schedule?.sessions ?? []).filter((s) => (s.roomId ? s.roomId === room?.id : s.room === name));
      const session = sessions.filter((s) => s.endMs > now).sort((a, b) => a.startMs - b.startMs)[0];
      return { name, room, session, live: conf?.streaming ? findStream(conf.rooms, { id: room?.id, name }) : undefined };
    }),
  );
</script>

{#each streams as { name, room, session, live }}
  <section class="card stack" aria-label={name}>
    {#if live}
      <button aria-label={t({ de: `Livestream aus ${name} ansehen`, en: `Watch live stream from ${name}` })} onclick={() => openExternal(live.link)}>
        <!-- Ohne Bild bleibt die Fläche mit dem Symbol -->
        {#if live.poster}<img src="{live.poster}?{visit}" alt="" loading="lazy" onerror={(e) => ((e.currentTarget as HTMLElement).hidden = true)} />{/if}
        <span class="play"><Icon name="play-fill" /></span>
      </button>
    {/if}
    {#if session}
      <p>
        {session.startMs <= now ? t({ de: "Jetzt:", en: "Now:" }) : t({ de: `Als Nächstes (${time(session.startMs, scheduleState.schedule!.timeZone)}):`, en: `Next (${time(session.startMs, scheduleState.schedule!.timeZone)}):` })}
        <a href={href("schedule", "s", session.guid)}>{session.title}</a>
      </p>
    {/if}
    <div>
      {#if room}<a class="chip" href={href("rooms", room.id)}>{name}</a>{:else}<strong>{name}</strong>{/if}
    </div>
  </section>
{/each}

<style>
  button {
    position: relative;
    display: grid;
    place-items: center;
    aspect-ratio: 16 / 9;
    padding: 0;
    overflow: hidden;
    background: var(--c-black);
    border: 0;
    color: var(--c-white);
    cursor: pointer;
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .play {
    position: relative;
    font-size: 4rem;
    line-height: 1;
    filter: drop-shadow(0 0 0.3rem var(--c-black));
  }
</style>
