<!--
  Einstellungen: nur, was man einstellen kann – keine Erklärungen, keine Anzeigen zum Zustand der App.
-->
<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings, updateSettings } from "$lib/core/settings.svelte";
  import { crashes } from "$lib/crash/reports.svelte";
  import { forgetSite } from "$lib/hub/leaving.svelte";
  import { nativeCall, nativeStatus } from "$lib/native/bridge";
  import EventSelect from "$lib/ui/EventSelect.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import TokenForm from "$lib/ui/TokenForm.svelte";
  import { THEMES } from "$themes/index";
  import NotifySettings from "./NotifySettings.svelte";
  import "./settings.css";

  const FONT_SCALES = [0.875, 1, 1.125, 1.25, 1.5, 1.75, 2];

  // Badge-Codes mit einer Kamera-App: Ab Android 12 muss man das einmal in den Systemeinstellungen einschalten (BadgeLink.kt)
  let badgeLinksOff = $state(false);
  const checkBadgeLinks = () => void nativeStatus().then((s) => (badgeLinksOff = s?.badgeLinks === "off"));
  $effect(checkBadgeLinks);
</script>

<!-- Rückkehr aus den Android-Einstellungen -->
<svelte:document onvisibilitychange={() => document.visibilityState === "visible" && checkBadgeLinks()} />

<PageHeader title={t({ de: "Einstellungen", en: "Settings" })} />

<div class="stack">
  <section class="settings-group"><EventSelect /></section>

  <section class="settings-group" aria-labelledby="look-title">
    <h2 id="look-title">{t({ de: "Darstellung", en: "Appearance" })}</h2>
    <label class="settings-row">
      <span>{t({ de: "Design", en: "Theme" })}</span>
      <select value={settings.theme} onchange={(e) => updateSettings({ theme: e.currentTarget.value })}>
        <option value="event">{t({ de: "Wie Veranstaltung", en: "Match event" })}</option>
        <option value="auto">{t({ de: "Hell/Dunkel wie System", en: "Light/dark like system" })}</option>
        {#each THEMES as th (th.id)}<option value={th.id}>{th.label}</option>{/each}
      </select>
    </label>
    <label class="settings-row">
      <span>{t({ de: "Schriftgröße", en: "Text size" })}</span>
      <select value={String(settings.fontScale)} onchange={(e) => updateSettings({ fontScale: Number(e.currentTarget.value) })}>
        {#each FONT_SCALES as f (f)}<option value={String(f)}>{Math.round(f * 100)} %</option>{/each}
      </select>
    </label>
    <label class="settings-row">
      <span>{t({ de: "Sprache", en: "Language" })}</span>
      <select value={settings.language} onchange={(e) => updateSettings({ language: e.currentTarget.value as "auto" | "de" | "en" })}>
        <option value="auto">{t({ de: "Wie System", en: "System default" })}</option>
        <option value="de">Deutsch</option>
        <option value="en">English</option>
      </select>
    </label>
  </section>

  <NotifySettings />

  <section class="settings-group" aria-labelledby="account-title">
    <h2 id="account-title">{t({ de: "Konto", en: "Account" })}</h2>
    <TokenForm compact />
  </section>

  {#if settings.allowedSites.length}
    <section class="settings-group" aria-labelledby="sites-title">
      <h2 id="sites-title">{t({ de: "Ohne Rückfrage öffnen", en: "Open without asking" })}</h2>
      <ul class="sites">
        {#each settings.allowedSites as site (site)}
          <li>
            <span>{site.replace(/^https:\/\//, "")}</span>
            <button aria-label={t({ de: `${site} entfernen`, en: `Remove ${site}` })} onclick={() => forgetSite(site)}><Icon name="x-lg" /></button>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <section class="settings-group links">
    <a class="settings-row" href={href("import")}><span>{t({ de: "Favoriten importieren", en: "Import favourites" })}</span><Icon name="chevron-right" /></a>
    {#if badgeLinksOff}
      <button class="settings-row" onclick={() => nativeCall("openByDefaultSettings").catch(() => {})}>
        <span>{t({ de: "Badge-Links in der App öffnen", en: "Open badge links in the app" })}</span><Icon name="box-arrow-up-right" />
      </button>
    {/if}
    <a class="settings-row" href={href("crash")}>
      <span>{t({ de: "Fehlerberichte", en: "Error reports" })}{crashes.list.length ? ` (${crashes.list.length})` : ""}</span><Icon name="chevron-right" />
    </a>
  </section>

  <p class="small muted">Hub Companion {__APP_VERSION__} · {t({ de: "Inoffizielle App, nicht vom CCC", en: "Unofficial app, not by the CCC" })}</p>
</div>

<style>
  p {
    margin: 0;
  }
  .links {
    gap: 0;
    padding-block: var(--space-1);
  }
  .sites {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .sites li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .sites button {
    flex: none;
    width: 2.75rem;
    height: 2.75rem;
    background: none;
    border: 0;
    color: var(--c-text);
    cursor: pointer;
  }
</style>
