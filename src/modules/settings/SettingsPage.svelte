<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { clearCache, getMe, type Me } from "$lib/api/hub";
  import { EVENTS, getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { settings, updateSettings } from "$lib/core/settings.svelte";
  import { openHubPage } from "$lib/hub/web";
  import Button from "$lib/ui/Button.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import { THEMES } from "$themes/index";

  const NEEDED_SCOPES = ["read_private", "interact"];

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
      {#each EVENTS as ev}<option value={ev.id}>{ev.name}{ev.motto ? ` – ${ev.motto}` : ""}</option>{/each}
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
    <span>{t({ de: "Sprache", en: "Language" })}</span>
    <select value={settings.lang} onchange={(e) => updateSettings({ lang: e.currentTarget.value as "de" | "en" })}>
      <option value="de">Deutsch</option>
      <option value="en">English</option>
    </select>
  </label>

  <section class="stack card">
    <h2>{t({ de: "Hub-API-Token", en: "Hub API token" })}</h2>
    <p class="small muted">
      {t({
        de: "Für deine Badges und das Einlösen in der App. Lege im Hub-Profil einen Token mit den Scopes „read_private“ und „interact“ an.",
        en: "For your badges and redeeming in the app. Create a token in your Hub profile with scopes “read_private” and “interact”.",
      })}
    </p>
    <div>
      <Button variant="ghost" icon="person-gear" onclick={() => openHubPage(`${getEvent(settings.eventId).hubBase}/${settings.lang}/me/`)}>
        {t({ de: "Hub-Profil öffnen", en: "Open Hub profile" })}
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
