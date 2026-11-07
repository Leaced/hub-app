<!--
  Video-/Audio-Player für Livestreams (HLS) und Aufzeichnungen (MP4/WebM/MP3).
  HLS spielt die Webansicht selbst ab, wenn sie kann, sonst hls.js (wird erst hier geladen).
-->
<script lang="ts">
  import { onDestroy } from "svelte";
  import { t } from "$lib/core/i18n";
  import type HlsType from "hls.js";

  let {
    src,
    format,
    kind = "video",
    poster = "",
    label,
  }: { src: string; format: "hls" | "file"; kind?: "video" | "audio"; poster?: string; label: string } = $props();

  let media: HTMLMediaElement | undefined = $state();
  let error = $state("");
  let hls: HlsType | null = null;

  function cleanup() {
    hls?.destroy();
    hls = null;
  }

  async function attach(el: HTMLMediaElement, url: string, fmt: "hls" | "file") {
    cleanup();
    error = "";
    if (fmt === "file" || el.canPlayType("application/vnd.apple.mpegurl")) {
      el.src = url;
      return;
    }
    const { default: Hls } = await import("hls.js/light"); // ohne DRM/Untertitel – reicht für die C3VOC-Streams
    if (!Hls.isSupported()) {
      el.src = url; // letzter Versuch
      return;
    }
    // Ohne Worker: der bräuchte blob:-Skripte, die die CSP nicht erlaubt
    const h = new Hls({ enableWorker: false, lowLatencyMode: false });
    h.on(Hls.Events.ERROR, (_e, data) => {
      if (data.fatal) error = t({ de: "Der Stream lässt sich gerade nicht abspielen.", en: "The stream cannot be played right now." });
    });
    h.loadSource(url);
    h.attachMedia(el);
    hls = h;
  }

  $effect(() => {
    if (media) void attach(media, src, format);
  });

  onDestroy(cleanup);

  function onerror() {
    error = t({ de: "Wiedergabe nicht möglich.", en: "Playback not possible." });
  }
</script>

<div class="player" class:audio={kind === "audio"}>
  {#if kind === "audio"}
    <audio bind:this={media} controls preload="none" aria-label={label} {onerror}></audio>
  {:else}
    <!-- svelte-ignore a11y_media_has_caption -->
    <video bind:this={media} controls playsinline preload="metadata" {poster} aria-label={label} {onerror}></video>
  {/if}
  {#if error}<p class="err" role="alert">{error}</p>{/if}
</div>

<style>
  .player {
    display: grid;
    gap: var(--space-2);
  }
  video {
    width: 100%;
    aspect-ratio: 16 / 9;
    background: var(--c-surface);
    border: 1px solid var(--c-border);
  }
  audio {
    width: 100%;
    min-height: 2.75rem;
  }
  .err {
    margin: 0;
    color: var(--c-danger);
  }
</style>
