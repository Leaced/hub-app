<!--
  Anmeldung mit API-Token für die aktuelle Veranstaltung: Anleitung, Eingabe, Prüfung.
  Der Token wird erst gespeichert, wenn der Hub ihn akzeptiert (/auth/me/). Ohne Netz lässt
  er sich auch ungeprüft speichern. Genutzt auf der Anmeldeseite und in den Einstellungen.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { ApiError } from "$lib/api/client";
  import { getMe, type Me } from "$lib/api/hub";
  import { NEEDED_SCOPES, signOut, storeToken } from "$lib/core/account";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { currentToken, settings, vault } from "$lib/core/settings.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { openExternal } from "$lib/hub/web";
  import Button from "./Button.svelte";

  let { onsaved, compact = false, replace = false }: { onsaved?: (ok: boolean) => void; compact?: boolean; /** gleich nach einem neuen Token fragen */ replace?: boolean } = $props();


  const event = $derived(getEvent(settings.eventId));
  const hasToken = $derived(!!currentToken());
  let tokenInput = $state("");
  let me = $state<Me | null>(null);
  let error = $state("");
  /** Prüfung ging nicht (kein Netz) → ungeprüft speichern anbieten */
  let offline = $state(false);
  let checking = $state(false);
  let replacing = $state(untrack(() => replace));
  let leaving = $state<"" | "ask" | "busy" | "failed">("");
  let leaveBox: HTMLElement | undefined = $state();
  // Rückfrage und Fehlschlag gleich vorlesen lassen
  $effect(() => {
    if (leaving === "ask" || leaving === "failed") leaveBox?.focus();
  });

  // Angemeldet: Konto anzeigen
  $effect(() => {
    const id = event.id;
    if (!hasToken) return;
    untrack(() => {
      me = null;
      getMe()
        .then((m) => getEvent(settings.eventId).id === id && (me = m))
        .catch(() => {});
    });
  });

  const store = storeToken;

  async function login(e?: SubmitEvent) {
    e?.preventDefault();
    const token = tokenInput.trim();
    error = "";
    offline = false;
    if (!token) {
      error = t({ de: "Bitte einen Token einfügen.", en: "Please paste a token." });
      return;
    }
    checking = true;
    try {
      me = await getMe(token);
      await store(token);
      tokenInput = "";
      replacing = false;
      onsaved?.(true);
    } catch (err) {
      if (err instanceof ApiError) {
        error =
          err.status === 401 || err.status === 403
            ? t({ de: "Der Hub kennt diesen Token nicht (abgelaufen oder für eine andere Veranstaltung?).", en: "The Hub does not accept this token (expired or for another event?)." })
            : `${t({ de: "Fehler vom Hub:", en: "Hub error:" })} ${err.message}`;
      } else {
        offline = true;
        error = t({ de: "Der Hub ist gerade nicht erreichbar.", en: "The Hub cannot be reached right now." });
      }
    } finally {
      checking = false;
    }
  }

  async function saveUnchecked() {
    await store(tokenInput.trim());
    tokenInput = "";
    offline = false;
    error = "";
    replacing = false;
    onsaved?.(true);
  }

  async function logout(revoke: boolean) {
    leaving = "busy";
    if (revoke && !(await signOut())) {
      leaving = "failed";
      return;
    }
    if (!revoke) await store("");
    me = null;
    leaving = "";
    onsaved?.(false);
  }

  const validUntil = $derived.by(() => {
    const ms = Date.parse(me?.token?.valid_until ?? "");
    return Number.isFinite(ms) ? new Date(ms).toLocaleDateString(settings.lang, { dateStyle: "medium" }) : "";
  });

  const missingScopes = $derived.by(() => {
    const scopes = me?.token?.scopes;
    return scopes ? NEEDED_SCOPES.filter((s) => !scopes.includes(s)) : [];
  });
</script>

<div class="stack">
  {#if hasToken && !replacing}
    <p class="ok" aria-live="polite">
      {#if me}
        ✓ {t({ de: "Angemeldet als", en: "Signed in as" })} <strong>{me.user?.display_name || me.user?.username || "?"}</strong>
      {:else}
        ✓ {t({ de: "Token hinterlegt", en: "Token stored" })}
      {/if}
    </p>
    {#if validUntil}<p class="small muted">{t({ de: "Gültig bis", en: "Valid until" })} {validUntil}</p>{/if}
    {#if missingScopes.length}
      <p class="warn">{t({ de: "Fehlende Berechtigungen:", en: "Missing scopes:" })} {missingScopes.join(", ")}</p>
    {/if}
    {#if leaving === "ask" || leaving === "failed"}
      <div class="stack leave" bind:this={leaveBox} tabindex="-1" role="group" aria-labelledby="leave-text">
        <p id="leave-text">
          {leaving === "ask"
            ? t({
                de: "Wirklich abmelden? Der Token wird im Hub widerrufen. Zum Anmelden verbindest du die App neu.",
                en: "Really log out? The token will be revoked in the Hub. To log in again, you connect the app anew.",
              })
            : t({
                de: "Der Hub hat den Token nicht widerrufen. Du kannst dich trotzdem abmelden – der Token bleibt dann gültig, bis du ihn im Hub unter „API-Tokens“ löschst.",
                en: "The Hub did not revoke the token. You can log out anyway – the token then stays valid until you delete it in the Hub under “API tokens”.",
              })}
        </p>
        <div class="row">
          {#if leaving === "ask"}
            <Button icon="box-arrow-right" onclick={() => logout(true)}>{t({ de: "Abmelden", en: "Log out" })}</Button>
          {:else}
            <Button icon="arrow-clockwise" onclick={() => logout(true)}>{t({ de: "Nochmal", en: "Retry" })}</Button>
            <Button variant="ghost" icon="box-arrow-right" onclick={() => logout(false)}>{t({ de: "Trotzdem abmelden", en: "Log out anyway" })}</Button>
          {/if}
          <Button variant="ghost" onclick={() => (leaving = "")}>{t({ de: "Abbrechen", en: "Cancel" })}</Button>
        </div>
      </div>
    {:else}
      <div class="row">
        <Button variant="ghost" icon="key" disabled={leaving === "busy"} onclick={() => (replacing = true)}>{t({ de: "Token ersetzen", en: "Replace token" })}</Button>
        <Button variant="ghost" icon="box-arrow-right" disabled={leaving === "busy"} onclick={() => (leaving = "ask")}>{t({ de: "Abmelden", en: "Log out" })}</Button>
      </div>
    {/if}
  {:else}
    {#if !compact}
      <p>
        {t({
          de: `Die App nutzt dein Konto im ${event.name}-Hub: Fahrplan mit Favoriten, Badges, Nachrichten und Benachrichtigungen. Dafür brauchst du einen API-Token.`,
          en: `The app uses your ${event.name} Hub account: schedule with favourites, badges, messages and notifications. For that you need an API token.`,
        })}
      </p>
    {/if}
    <ol class="steps">
      <li>
        {t({ de: "Im Hub anmelden und die Seite „API-Tokens“ öffnen:", en: "Log in to the Hub and open the “API tokens” page:" })}
        <div class="step-action">
          <Button variant="ghost" icon="key" onclick={() => openExternal(hubLinks(event, settings.lang).apiTokens)}>
            {t({ de: "API-Tokens öffnen", en: "Open API tokens" })}
          </Button>
        </div>
      </li>
      <li>
        {t({ de: "Neuen Token anlegen und diese Berechtigungen (Scopes) auswählen:", en: "Create a new token with these permissions (scopes):" })}
        <code class="scopes">{NEEDED_SCOPES.join(", ")}</code>
      </li>
      <li>{t({ de: "Token kopieren, hierher zurückkommen und einfügen.", en: "Copy the token, come back here and paste it." })}</li>
    </ol>

    <form class="row token-form" onsubmit={login}>
      <label class="sr-only" for="token-input">API-Token</label>
      <input id="token-input" class="grow input" type="password" bind:value={tokenInput} autocomplete="off" placeholder="API-Token" />
      <Button type="submit" icon="box-arrow-in-right" disabled={checking}>{t({ de: "Anmelden", en: "Log in" })}</Button>
    </form>

    <div aria-live="polite" class="stack">
      {#if checking}<p class="muted">{t({ de: "Token wird geprüft …", en: "Checking token …" })}</p>{/if}
      {#if error}<p class="err">{error}</p>{/if}
      {#if offline}
        <div><Button variant="ghost" onclick={saveUnchecked}>{t({ de: "Ungeprüft speichern", en: "Save without check" })}</Button></div>
      {/if}
    </div>
    {#if replacing && !replace}
      <div><Button variant="ghost" onclick={() => ((replacing = false), (error = ""))}>{t({ de: "Abbrechen", en: "Cancel" })}</Button></div>
    {/if}
  {/if}
  <p class="small muted">
    {vault.used
      ? t({ de: "Der Token liegt verschlüsselt auf diesem Gerät.", en: "The token is stored encrypted on this device." })
      : t({ de: "Der Token wird unverschlüsselt im App-Datenordner gespeichert.", en: "The token is stored unencrypted in the app data folder." })}
  </p>
</div>

<style>
  p {
    margin: 0;
  }
  .leave:focus {
    outline: none;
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
    min-height: 2.75rem;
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
