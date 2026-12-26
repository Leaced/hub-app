<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { getEvent } from "$lib/config/events";
  import { href } from "$lib/core/router.svelte";
  import { crashes } from "$lib/crash/reports.svelte";
  import { features, loadFeatures } from "$lib/hub/features.svelte";
  import { hubSite, loadHubSite } from "$lib/hub/site.svelte";
  import EventSelect from "$lib/ui/EventSelect.svelte";
  import { refreshRemoteConfig, remote } from "$lib/config/remote.svelte";
  import { t } from "$lib/core/i18n";
  import { settings, updateSettings } from "$lib/core/settings.svelte";
  import TokenForm from "$lib/ui/TokenForm.svelte";
  import FilePicker from "../import/FilePicker.svelte";
  import NotifySettings from "./NotifySettings.svelte";
  import { forgetSite } from "$lib/hub/leaving.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import { THEMES } from "$themes/index";
  import { systemFontScale } from "$lib/core/platform";

  const FONT_SCALES = [0.875, 1, 1.125, 1.25, 1.5, 1.75, 2];

  // Stand des Menüs, das die App aus dem Hub gelesen hat (0 = eingebautes Menü)
  const menuAt = $derived(hubSite.key === `${getEvent(settings.eventId).id}:${settings.lang}` && hubSite.site?.nav ? hubSite.site.navAt : 0);
  function reloadMenu() {
    const ev = getEvent(settings.eventId);
    void loadHubSite(ev, settings.lang, true);
    void loadFeatures(ev, settings.lang, true);
  }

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
  <EventSelect />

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
    <h2>{t({ de: "Konto", en: "Account" })} ({getEvent(settings.eventId).name})</h2>
    <TokenForm compact />
  </section>

  <section class="stack card">
    <h2>{t({ de: "Favoriten importieren", en: "Import favourites" })}</h2>
    <p class="small muted">
      {t({
        de: "Aus einem Export der App „EventFahrplan“ (Text oder JSON). Vor dem Übernehmen siehst du eine Vorschau.",
        en: "From an export of the “EventFahrplan” app (text or JSON). You see a preview before anything is imported.",
      })}
    </p>
    <div class="row">
      <FilePicker variant="ghost" />
      <a class="link-btn" href={href("import")}>{t({ de: "So geht’s", en: "How it works" })}</a>
    </div>
  </section>

  <section class="stack card">
    <h2>{t({ de: "Externe Links", en: "External links" })}</h2>
    <p class="small muted">
      {settings.allowedSites.length
        ? t({ de: "Diese Seiten öffnen ohne Rückfrage:", en: "These sites open without asking:" })
        : t({ de: "Vor fremden Seiten fragt die App nach. Seiten, die du dort immer erlaubst, stehen dann hier.", en: "The app asks before opening external sites. Sites you always allow will be listed here." })}
    </p>
    {#if settings.allowedSites.length}
      <ul class="sites">
        {#each settings.allowedSites as site (site)}
          <li>
            <span>{site.replace(/^https:\/\//, "")}</span>
            <button aria-label={t({ de: `${site} nicht mehr erlauben`, en: `No longer allow ${site}` })} onclick={() => forgetSite(site)}><Icon name="x-lg" /></button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="stack card">
    <h2>{t({ de: "Menü", en: "Menu" })}</h2>
    <p class="small muted">
      {t({
        de: "Das Menü kommt direkt aus dem Hub dieser Veranstaltung. Neue Seiten erscheinen automatisch.",
        en: "The menu comes straight from this event's Hub. New pages appear automatically.",
      })}
    </p>
    <p class="small" aria-live="polite">
      {menuAt
        ? `${t({ de: "Aus dem Hub gelesen:", en: "Read from the Hub:" })} ${new Date(menuAt).toLocaleString(settings.lang)}`
        : t({ de: "Der Hub war noch nicht lesbar – es gilt das eingebaute Menü.", en: "The Hub could not be read yet – using the built-in menu." })}
    </p>
    <div>
      <Button variant="ghost" icon="arrow-clockwise" disabled={features.checking || hubSite.loading} onclick={reloadMenu}>
        {t({ de: "Jetzt neu laden", en: "Reload now" })}
      </Button>
    </div>
  </section>

  <section class="stack card">
    <h2>{t({ de: "Fehlerberichte", en: "Error reports" })}</h2>
    <p class="small muted">
      {crashes.list.length
        ? t({ de: `${crashes.list.length} gespeichert`, en: `${crashes.list.length} stored` })
        : t({ de: "Keine Fehler aufgezeichnet.", en: "No errors recorded." })}
    </p>
    <div><a class="link-btn" href={href("crash")}>{t({ de: "Fehlerberichte ansehen", en: "View error reports" })}</a></div>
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
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-1);
  }
  select {
    min-height: 2.75rem;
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
    overflow-wrap: anywhere;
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
  .link-btn {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
  }
</style>
