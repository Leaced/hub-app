<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { AUTO_EVENT, getEvent, getEvents } from "$lib/config/events";
  import { refreshRemoteConfig, remote } from "$lib/config/remote.svelte";
  import { t } from "$lib/core/i18n";
  import { settings, updateSettings } from "$lib/core/settings.svelte";
  import TokenForm from "$lib/ui/TokenForm.svelte";
  import NotifySettings from "./NotifySettings.svelte";
  import Button from "$lib/ui/Button.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import { THEMES } from "$themes/index";
  import { systemFontScale } from "$lib/core/platform";

  const FONT_SCALES = [0.875, 1, 1.125, 1.25, 1.5, 1.75, 2];

  let refreshing = $state(false);
  let refreshMsg = $state("");
  async function refresh() {
    refreshing = true;
    const ok = await refreshRemoteConfig();
    refreshMsg = ok
      ? t({ de: "Konfiguration aktualisiert.", en: "Configuration updated." })
      : t({ de: "Konnte nicht geladen werden – eingebaute bzw. gespeicherte Werte bleiben aktiv.", en: "Could not load – built-in or cached values stay active." });
    refreshing = false;
  }

</script>

<PageHeader title={t({ de: "Einstellungen", en: "Settings" })} />

<div class="stack">
  <label class="field">
    <span>{t({ de: "Veranstaltung", en: "Event" })}</span>
    <select value={settings.eventId} onchange={(e) => updateSettings({ eventId: e.currentTarget.value })}>
      <option value={AUTO_EVENT}>{t({ de: "Automatisch", en: "Automatic" })} ({getEvent(AUTO_EVENT).name})</option>
      {#each getEvents() as ev (ev.id)}<option value={ev.id}>{ev.name}{ev.motto ? ` – ${ev.motto}` : ""}</option>{/each}
    </select>
  </label>

  <label class="field">
    <span>{t({ de: "Design", en: "Theme" })}</span>
    <select value={settings.theme} onchange={(e) => updateSettings({ theme: e.currentTarget.value })}>
      <option value="event">{t({ de: "Passend zur Veranstaltung", en: "Match event" })}</option>
      <option value="auto">{t({ de: "Hell/Dunkel wie System", en: "Light/dark like system" })}</option>
      {#each THEMES as th}<option value={th.id}>{th.label}</option>{/each}
    </select>
  </label>

  <label class="field">
    <span>{t({ de: "Schriftgröße (zusätzlich zum System)", en: "Text size (on top of system)" })}</span>
    <select value={String(settings.fontScale)} onchange={(e) => updateSettings({ fontScale: Number(e.currentTarget.value) })}>
      {#each FONT_SCALES as f}<option value={String(f)}>{Math.round(f * 100)} %</option>{/each}
    </select>
    <span class="small muted">
      {t({
        de: `Die Schriftgröße aus den Systemeinstellungen (${Math.round(systemFontScale() * 100)} %) wird übernommen; Hub-Webseiten folgen nur dieser.`,
        en: `The system text size (${Math.round(systemFontScale() * 100)} %) is applied; Hub web pages follow only that.`,
      })}
    </span>
  </label>

  <label class="field">
    <span>{t({ de: "Sprache", en: "Language" })}</span>
    <select value={settings.language} onchange={(e) => updateSettings({ language: e.currentTarget.value as "auto" | "de" | "en" })}>
      <option value="auto">{t({ de: "Wie System", en: "System default" })}</option>
      <option value="de">Deutsch</option>
      <option value="en">English</option>
    </select>
  </label>

  <NotifySettings />

  <section class="stack card">
    <h2>{t({ de: "Hub-API-Token", en: "Hub API token" })} ({getEvent(settings.eventId).name})</h2>
    <TokenForm />
  </section>

  <section class="stack card">
    <h2>{t({ de: "Konfiguration", en: "Configuration" })}</h2>
    <p class="small muted">
      {t({ de: "Veranstaltungen und Menüeinträge werden nachgeladen. Stand:", en: "Events and menu entries are loaded remotely. Status:" })}
      {remote.source === "builtin"
        ? t({ de: "eingebaut", en: "built-in" })
        : `${remote.source === "network" ? t({ de: "aktuell", en: "current" }) : t({ de: "zwischengespeichert", en: "cached" })}, ${new Date(remote.updatedAt ?? "").toLocaleString(settings.lang)}`}
    </p>
    <div>
      <Button variant="ghost" icon="arrow-clockwise" disabled={refreshing} onclick={refresh}>
        {t({ de: "Jetzt aktualisieren", en: "Refresh now" })}
      </Button>
    </div>
    {#if refreshMsg}<p class="small">{refreshMsg}</p>{/if}
  </section>

  <p class="small muted">
    {t({
      de: "Inoffizielle App, nicht vom CCC. Daten: Hub-API. Quellcode: MIT.",
      en: "Unofficial app, not by the CCC. Data: Hub API. Source code: MIT.",
    })}
  </p>
</div>

<style>
  .field {
    display: grid;
    gap: var(--space-1);
  }
  select {
    min-height: 44px;
    padding: 0 var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  .card {
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    padding: var(--space-3);
  }
  h2 {
    margin: 0;
  }
</style>
