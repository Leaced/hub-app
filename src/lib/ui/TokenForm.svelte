<!--
  API-Token für die aktuelle Veranstaltung: Anleitung, Eingabe, Prüfung.
  Genutzt in den Einstellungen und im Einrichtungsdialog.
-->
<script lang="ts">
  import { clearCache, getMe, type Me } from "$lib/api/hub";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { currentToken, setToken, settings } from "$lib/core/settings.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { openHubPage } from "$lib/hub/web";
  import { resetFavorites } from "$lib/schedule/sync.svelte";
  import { applyNotificationSettings } from "$lib/notify/manager";
  import Button from "./Button.svelte";

  let { onsaved }: { onsaved?: (ok: boolean) => void } = $props();

  const NEEDED_SCOPES = ["read_private", "interact", "read_favorites", "write_favorites", "messages"];

  const event = $derived(getEvent(settings.eventId));
  let tokenInput = $state(currentToken());
  let check = $state<{ ok: true; me: Me } | { ok: false; error: string } | null>(null);
  let checking = $state(false);

  async function save() {
    await setToken(event.id, tokenInput);
    clearCache();
    check = null;
    void resetFavorites(event.id);
    void applyNotificationSettings();
    if (!currentToken()) return onsaved?.(false);
    checking = true;
    try {
      check = { ok: true, me: await getMe() };
    } catch (e) {
      check = { ok: false, error: e instanceof Error ? e.message : String(e) };
    } finally {
      checking = false;
    }
    onsaved?.(check?.ok === true);
  }

  const missingScopes = $derived.by(() => {
    if (!check || !check.ok) return [];
    const scopes = check.me.token?.scopes;
    return scopes ? NEEDED_SCOPES.filter((s) => !scopes.includes(s)) : [];
  });
</script>

<div class="stack">
  <p>
    {t({
      de: `Mit einem API-Token des ${event.name}-Hubs siehst du deine Badges, löst sie direkt in der App ein und deine Fahrplan-Favoriten werden mit dem Hub abgeglichen.`,
      en: `With an API token from the ${event.name} Hub you see your badges, redeem them right in the app and your schedule favourites are synced with the Hub.`,
    })}
  </p>
  <ol class="steps">
    <li>
      {t({ de: "Im Hub anmelden und die Seite „API-Tokens“ öffnen:", en: "Log in to the Hub and open the “API tokens” page:" })}
      <div class="step-action">
        <Button variant="ghost" icon="key" onclick={() => openHubPage(hubLinks(event, settings.lang).apiTokens)}>
          {t({ de: "API-Tokens öffnen", en: "Open API tokens" })}
        </Button>
      </div>
    </li>
    <li>
      {t({ de: "Neuen Token anlegen und diese Berechtigungen (Scopes) auswählen:", en: "Create a new token with these permissions (scopes):" })}
      <code class="scopes">{NEEDED_SCOPES.join(", ")}</code>
    </li>
    <li>{t({ de: "Token kopieren, mit „← App“ zurückkommen und hier einfügen.", en: "Copy the token, return with “← App” and paste it here." })}</li>
  </ol>

  <form
    class="row token-form"
    onsubmit={(e) => {
      e.preventDefault();
      save();
    }}
  >
    <label class="sr-only" for="token-input">API-Token</label>
    <input id="token-input" class="grow input" type="password" bind:value={tokenInput} autocomplete="off" placeholder="API-Token" />
    <Button type="submit" disabled={checking}>{t({ de: "Speichern & prüfen", en: "Save & check" })}</Button>
  </form>

  <div aria-live="polite">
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
  </div>
  <p class="small muted">
    {t({ de: "Der Token wird unverschlüsselt im App-Datenordner gespeichert.", en: "The token is stored unencrypted in the app data folder." })}
  </p>
</div>

<style>
  p {
    margin: 0;
  }
  .steps {
    margin: 0;
    padding-left: 1.4rem;
    display: grid;
    gap: var(--space-2);
  }
  .step-action {
    margin-top: var(--space-1);
  }
  .scopes {
    display: block;
    margin-top: var(--space-1);
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    overflow-wrap: anywhere;
  }
  .token-form {
    flex-wrap: nowrap;
  }
  .input {
    min-width: 0;
    min-height: 44px;
    padding: 0 var(--space-3);
    background: var(--c-bg);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  .ok {
    color: var(--c-success);
  }
  .warn {
    color: var(--c-warning);
  }
  .err {
    color: var(--c-danger);
  }
</style>
