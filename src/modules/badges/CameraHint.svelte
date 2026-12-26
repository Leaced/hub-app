<!--
  Badge-Codes auch mit einer Kamera-App scannen: Ab Android 12 muss man der App dafür einmal
  erlauben, Links von events.ccc.de zu öffnen (BadgeLink.kt). Steht nur da, solange das fehlt.
-->
<script lang="ts">
  import { t } from "$lib/core/i18n";
  import { nativeCall, nativeStatus } from "$lib/native/bridge";
  import Button from "$lib/ui/Button.svelte";

  let off = $state(false);
  const check = () => void nativeStatus().then((s) => (off = s?.badgeLinks === "off"));
  $effect(check);
</script>

<!-- Rückkehr aus den Android-Einstellungen -->
<svelte:document onvisibilitychange={() => document.visibilityState === "visible" && check()} />

{#if off}
  <details>
    <summary>{t({ de: "Auch mit der Kamera-App scannen", en: "Scan with the camera app, too" })}</summary>
    <div class="stack">
      <p>{t({ de: "Android muss Badge-Links einmal für diese App freigeben:", en: "Android needs your permission once to open badge links in this app:" })}</p>
      <ol>
        <li>{t({ de: "Android-Einstellungen öffnen", en: "Open the Android settings" })}</li>
        <li>{t({ de: "„Link hinzufügen“ antippen", en: "Tap “Add link”" })}</li>
        <li>{t({ de: "„events.ccc.de“ ankreuzen und hinzufügen", en: "Tick “events.ccc.de” and add it" })}</li>
      </ol>
      <p class="small muted">{t({ de: "Alle anderen Hub-Seiten öffnen weiter im Browser.", en: "All other Hub pages still open in the browser." })}</p>
      <div>
        <Button variant="ghost" icon="gear" onclick={() => nativeCall("openByDefaultSettings").catch(() => {})}>
          {t({ de: "Android-Einstellungen", en: "Android settings" })}
        </Button>
      </div>
    </div>
  </details>
{/if}

<style>
  summary {
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    color: var(--c-link);
    cursor: pointer;
  }
  p,
  ol {
    margin: 0;
  }
  ol {
    padding-left: 1.4rem;
  }
</style>
