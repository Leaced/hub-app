///<reference types="svelte" />
;
import { onDestroy, onMount } from "svelte";
import { t } from "$lib/core/i18n";
import Button from "$lib/ui/Button.svelte";
import Spinner from "$lib/ui/Spinner.svelte";
import { loadDecoder, openCamera, stopStream } from "./scanner";

;type $$ComponentProps =  { onresult: (content: string) => void; onclose: () => void };function $$render() {

  
  
  
  
  

  let { onresult, onclose }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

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
            : e instanceof Error
              ? e.message
              : String(e);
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
;
async () => {


 { svelteHTML.createElement("svelte:window", {  "onkeydown":(e) => e.key === "Escape" && close(),});}

 { svelteHTML.createElement("div", {       "class":`scanner`,"role":`dialog`,"aria-modal":`true`,"aria-label":t({ de: "QR-Code scannen", en: "Scan QR code" }),});
  
   { const $$_video1 = svelteHTML.createElement("video", {  "playsinline":true,"muted":true,});video = $$_video1; }
   { svelteHTML.createElement("div", {   "class":`frame`,"aria-hidden":`true`,}); }
   { svelteHTML.createElement("div", { "class":`status`,});
    if(error){
       { svelteHTML.createElement("p", {   "class":`err`,"role":`alert`,});error; }
    } else if (!ready){
       { const $$_rennipS2C = __sveltets_2_ensureComponent(Spinner); new $$_rennipS2C({ target: __sveltets_2_any(), props: {  "label":t({ de: "Kamera startet …", en: "Starting camera …" }),}});}
    }else{
       { svelteHTML.createElement("p", {});t({ de: "QR-Code in den Rahmen halten", en: "Hold the QR code inside the frame" }); }
    }
     { const $$_div2 = svelteHTML.createElement("div", { });cancelWrap = $$_div2; { const $$_nottuB3C = __sveltets_2_ensureComponent(Button); new $$_nottuB3C({ target: __sveltets_2_any(), props: {     children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"icon":`x-lg`,"onclick":close,}});t({ de: "Abbrechen", en: "Cancel" }); Button} }
   }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const QrScanner__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type QrScanner__SvelteComponent_ = ReturnType<typeof QrScanner__SvelteComponent_>;
/*Ωignore_endΩ*/export default QrScanner__SvelteComponent_;