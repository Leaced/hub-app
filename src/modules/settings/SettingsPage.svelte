<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { clearCache, getMe, type Me } from "$lib/api/hub";
  import { AUTO_EVENT, getEvent, getEvents } from "$lib/config/events";
  import { refreshRemoteConfig, remote } from "$lib/config/remote.svelte";
  import { t } from "$lib/core/i18n";
  import { settings, updateSettings } from "$lib/core/settings.svelte";
  import { openHubPage } from "$lib/hub/web";
  import { hubLinks } from "$lib/hub/links";
  import Button from "$lib/ui/Button.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import { THEMES } from "$themes/index";
  import { systemFontScale } from "$lib/core/platform";
  import { applyNotificationSettings } from "$lib/notify/manager";

  async function setNotify(patch: Partial<typeof settings>) {
    await updateSettings(patch);
    await applyNotificationSettings();
  }

  const NEEDED_SCOPES = ["read_private", "interact", "read_favorites", "write_favorites"];
  const FONT_SCALES = [0.875, 1, 1.125, 1.25, 1.5, 1.75, 2];

  let tokenInput = $state(settings.apiToken);
  let check = $state<{ ok: true; me: Me } | { ok: false; error: string } | null>(null);
  let checking = $state(false);

  async function saveToken() {
    await updateSettings({ apiToken: tokenInput.trim() });
    clearCache();
    check = null;
    if (!settings.apiToken) return;
    checking = true;
    try {
      check = { ok: true, me: await getMe() };
    } catch (e) {
      check = { ok: false, error: e instanceof Error ? e.message : String(e) };
    } finally {
      checking = false;
    }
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

  const missingScopes = $derived.by(() => {
    if (!check || !check.ok) return [];
    const scopes = check.me.token?.scopes;
    return scopes ? NEEDED_SCOPES.filter((s) => !scopes.includes(s)) : [];
  });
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
    <select value={settings.lang} onchange={(e) => updateSettings({ lang: e.currentTarget.value as "de" | "en" })}>
      <option value="de">Deutsch</option>
      <option value="en">English</option>
    </select>
  </label>

  <section class="stack card">
    <h2>{t({ de: "Benachrichtigungen", en: "Notifications" })}</h2>
    <label class="field">
      <span>{t({ de: "Erinnerung vor Favoriten", en: "Reminder before favourites" })}</span>
      <select value={String(settings.reminderMinutes)} onchange={(e) => setNotify({ reminderMinutes: Number(e.currentTarget.value) })}>
        <option value="0">{t({ de: "Aus", en: "Off" })}</option>
        {#each [5, 10, 15, 30] as m}<option value={String(m)}>{m} {t({ de: "Minuten vorher", en: "minutes before" })}</option>{/each}
      </select>
    </label>
    <label class="check">
      <input type="checkbox" checked={settings.notifyFavoriteChanges} onchange={(e) => setNotify({ notifyFavoriteChanges: e.currentTarget.checked })} />
      <span>{t({ de: "Wenn sich ein Favorit ändert (Zeit, Raum, Titel, entfällt)", en: "When a favourite changes (time, room, title, cancelled)" })}</span>
    </label>
    <label class="check">
      <input type="checkbox" checked={settings.notifyScheduleChanges} onchange={(e) => setNotify({ notifyScheduleChanges: e.currentTarget.checked })} />
      <span>{t({ de: "Wenn eine neue Fahrplan-Version erscheint", en: "When a new schedule version is published" })}</span>
    </label>
    <p class="small muted">
      {t({
        de: "Android prüft auch bei geschlossener App etwa alle 30 Minuten (mit Internet). Unter Linux nur, solange die App offen ist.",
        en: "Android also checks about every 30 minutes while the app is closed (with internet). On Linux only while the app is open.",
      })}
    </p>
  </section>

  <section class="stack card">
    <h2>{t({ de: "Hub-API-Token", en: "Hub API token" })}</h2>
    <p class="small muted">
      {t({
        de: "Für deine Badges, das Einlösen in der App und den Abgleich der Fahrplan-Favoriten. Lege im Hub einen Token mit den Scopes „read_private“, „interact“, „read_favorites“ und „write_favorites“ an.",
        en: "For your badges, redeeming in the app and syncing schedule favourites. Create a token in the Hub with scopes “read_private”, “interact”, “read_favorites” and “write_favorites”.",
      })}
    </p>
    <div>
      <Button variant="ghost" icon="key" onclick={() => openHubPage(hubLinks(getEvent(settings.eventId), settings.lang).apiTokens)}>
        {t({ de: "API-Tokens im Hub verwalten", en: "Manage API tokens in the Hub" })}
      </Button>
    </div>
    <form
      class="row"
      onsubmit={(e) => {
        e.preventDefault();
        saveToken();
      }}
    >
      <input class="grow input" type="password" bind:value={tokenInput} autocomplete="off" placeholder="Token" />
      <Button type="submit" disabled={checking}>{t({ de: "Speichern & prüfen", en: "Save & check" })}</Button>
    </form>
    {#if check?.ok}
      <p class="ok">
        ✓ {t({ de: "Angemeldet als", en: "Signed in as" })}
        <strong>{check.me.user.display_name || check.me.user.username || "?"}</strong>
      </p>
      {#if missingScopes.length}
        <p class="warn">{t({ de: "Fehlende Scopes:", en: "Missing scopes:" })} {missingScopes.join(", ")}</p>
      {/if}
    {:else if check && !check.ok}
      <p class="err">{check.error}</p>
    {/if}
    <p class="small muted">
      {t({
        de: "Der Token wird unverschlüsselt im App-Datenordner gespeichert.",
        en: "The token is stored unencrypted in the app data folder.",
      })}
    </p>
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
  .check {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    min-height: 44px;
  }
  .check input {
    width: 1.4rem;
    height: 1.4rem;
    margin-top: 0.1rem;
    flex: none;
    accent-color: var(--c-primary);
  }
  select,
  .input {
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
  .card .input {
    background: var(--c-bg);
  }
  h2 {
    margin: 0;
  }
  .ok {
    color: var(--c-success);
    margin: 0;
  }
  .warn {
    color: var(--c-warning);
    margin: 0;
  }
  .err {
    color: var(--c-danger);
    margin: 0;
  }
</style>
