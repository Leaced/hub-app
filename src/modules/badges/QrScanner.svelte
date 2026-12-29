<!-- Vollbild-Kameraansicht. Ruft onresult mit dem QR-Inhalt auf oder onclose beim Abbrechen. -->
<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { errorText } from "$lib/core/errors";
  import { t } from "$lib/core/i18n";
  import Button from "$lib/ui/Button.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import { loadDecoder, openCamera, stopStream } from "./scanner";

  let { onresult, onclose }: { onresult: (content: string) => void; onclose: () => void } = $props();

  let video: HTMLVideoElement;
  let stream: MediaStream | null = null;
  let error = $state("");
  let ready = $state(false);
  let raf = 0;
  let done = false;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const MAX = 640;
  let last = 0;

  async function start() {
    try {
      const [decode, s] = await Promise.all([loadDecoder(), openCamera()]);
      stream = s;
      video.srcObject = s;
      await video.play();
      ready = true;
      const tick = (now: number) => {
        if (done) return;
        raf = requestAnimationFrame(tick);
        if (now - last < 120 || video.readyState < 2) return; // ~8 Bilder/s reichen
        last = now;
        const scale = Math.min(1, MAX / Math.max(video.videoWidth, video.videoHeight));
        const w = Math.round(video.videoWidth * scale);
        const h = Math.round(video.videoHeight * scale);
        if (!w || !h) return;
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(video, 0, 0, w, h);
        const img = ctx.getImageData(0, 0, w, h);
        const code = decode(img.data, w, h, { inversionAttempts: "attemptBoth" });
        if (code?.data) {
          done = true;
          navigator.vibrate?.(60);
          stop();
          onresult(code.data);
        }
      };
      raf = requestAnimationFrame(tick);
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      error =
        name === "NotAllowedError"
          ? t({ de: "Keine Kamera-Berechtigung.", en: "No camera permission." })
          : name === "NotFoundError"
            ? t({ de: "Keine Kamera gefunden.", en: "No camera found." })
            : errorText(e);
    }
  }

  function stop() {
    cancelAnimationFrame(raf);
    stopStream(stream);
    stream = null;
  }

  function close() {
    done = true;
    stop();
    onclose();
  }

  let cancelWrap: HTMLDivElement | undefined = $state();
  onMount(() => {
    cancelWrap?.querySelector("button")?.focus();
    start();
  });
  onDestroy(() => {
    done = true;
    stop();
  });
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && close()} />

<div class="scanner" role="dialog" aria-modal="true" aria-label={t({ de: "QR-Code scannen", en: "Scan QR code" })}>
  <!-- svelte-ignore a11y_media_has_caption -->
  <video bind:this={video} playsinline muted></video>
  <div class="frame" aria-hidden="true"></div>
  <div class="status">
    {#if error}
      <p class="err" role="alert">{error}</p>
    {:else if !ready}
      <Spinner label={t({ de: "Kamera startet …", en: "Starting camera …" })} />
    {:else}
      <p>{t({ de: "QR-Code in den Rahmen halten", en: "Hold the QR code inside the frame" })}</p>
    {/if}
    <div bind:this={cancelWrap}><Button variant="ghost" icon="x-lg" onclick={close}>{t({ de: "Abbrechen", en: "Cancel" })}</Button></div>
  </div>
</div>

<style>
  /* Über dem Kamerabild Schwarz und Weiß, unabhängig vom Design */
  .scanner {
    position: fixed;
    inset: 0;
    z-index: 100;
    background: var(--c-black);
    display: grid;
    place-items: center;
  }
  video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .frame {
    position: relative;
    width: min(70vw, 18.75rem);
    aspect-ratio: 1;
    border: 3px solid var(--c-primary);
    box-shadow: 0 0 0 100vmax color-mix(in srgb, var(--c-black) 45%, transparent);
  }
  .status {
    position: absolute;
    left: 0;
    right: 0;
    bottom: calc(var(--space-5) + env(safe-area-inset-bottom));
    display: grid;
    justify-items: center;
    gap: var(--space-3);
    color: var(--c-white);
    text-align: center;
    padding: 0 var(--space-4);
  }
  .status :global(.btn) {
    background: color-mix(in srgb, var(--c-black) 60%, transparent);
    color: var(--c-white);
  }
  .err {
    color: var(--c-bg);
    background: var(--c-danger);
    padding: var(--space-2) var(--space-3);
  }
</style>
