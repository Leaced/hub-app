<!--
  Anmeldung mit API-Token für die aktuelle Veranstaltung: Anleitung, Eingabe, Prüfung.
  Angelegt wird der Token im Hub (Browser-Tab), eingefügt von Hand.
  Der Token wird erst gespeichert, wenn der Hub ihn akzeptiert (/auth/me/). Ohne Netz lässt
  er sich auch ungeprüft speichern. Genutzt auf der Anmeldeseite und in den Einstellungen.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { ApiError } from "$lib/api/client";
  import { getMe, type Me } from "$lib/api/hub";
  import { signOut, storeToken } from "$lib/core/account";
  import { errorText } from "$lib/core/errors";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { currentToken, settings, vault } from "$lib/core/settings.svelte";
  import { EXTRA_SCOPES, extractToken, missingScopes } from "$lib/core/token";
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
  /** Der Token gilt, aber diese Berechtigungen fehlen ihm → nachfragen */
  let lacking = $state<string[]>([]);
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

  async function login(e?: SubmitEvent) {
    e?.preventDefault();
    const token = extractToken(tokenInput);
    error = "";
    offline = false;
    lacking = [];
    if (!token) {
      error = t({ de: "Bitte einen Token einfügen.", en: "Please paste a token." });
      return;
    }
    checking = true;
    try {
      const found = await getMe(token);
      lacking = missingScopes(found.token?.scopes);
      if (!lacking.length) await save();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        error = t({ de: "Der Hub kennt diesen Token nicht (unvollständig, abgelaufen oder für eine andere Veranstaltung?).", en: "The Hub does not accept this token (incomplete, expired or for another event?)." });
      } else {
        offline = !(err instanceof ApiError);
        error = offline ? t({ de: "Der Hub ist gerade nicht erreichbar.", en: "The Hub cannot be reached right now." }) : errorText(err);
      }
    } finally {
      checking = false;
    }
  }

  async function save() {
    await storeToken(extractToken(tokenInput));
    tokenInput = "";
    offline = false;
    lacking = [];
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
    if (!revoke) await storeToken("");
    me = null;
    leaving = "";
    onsaved?.(false);
  }

  const validUntil = $derived.by(() => {
    const ms = Date.parse(me?.token?.valid_until ?? "");
    return Number.isFinite(ms) ? new Date(ms).toLocaleDateString(settings.lang, { dateStyle: "medium" }) : "";
  });

  const missing = $derived(missingScopes(me?.token?.scopes));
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
    {#if missing.length}
      <p class="warn">{t({ de: "Fehlende Berechtigungen:", en: "Missing scopes:" })} {missing.join(", ")}</p>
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
        {t({ de: "Öffne im Hub die Seite „API Tokens“. Melde dich an, falls der Hub danach fragt.", en: "Open the “API Tokens” page in the Hub. Log in if the Hub asks for it." })}
        <div class="step-action">
          <Button variant={compact && !replace ? "ghost" : "primary"} icon="box-arrow-up-right" onclick={() => openExternal(hubLinks(event, settings.lang).apiTokens)}>
            {t({ de: "API Tokens öffnen", en: "Open API Tokens" })}
          </Button>
        </div>
      </li>
      <li>
        {t({
          de: "Gib einen Namen ein, zum Beispiel „Hub Companion“. Lass die gesetzten Häkchen stehen und setze diese drei dazu:",
          en: "Enter a name, for example “Hub Companion”. Keep the boxes that are already ticked and tick these three as well:",
        })}
        <ul class="scopes">
          {#each EXTRA_SCOPES as s (s.scope)}<li>{t(s.label)} <code>({s.scope})</code></li>{/each}
        </ul>
      </li>
      <li>
        {t({
          de: "Tippe auf „Erstellen“ und kopiere den neuen Token. Er beginnt mit „c3hub_“. Der Hub zeigt ihn nur einmal.",
          en: "Tap “Create” and copy the new token. It starts with “c3hub_”. The Hub shows it only once.",
        })}
      </li>
      <li>{t({ de: "Komm hierher zurück und füge ihn ein:", en: "Come back here and paste it:" })}</li>
    </ol>

    <form class="row token-form" onsubmit={login}>
      <label class="sr-only" for="token-input">API-Token</label>
      <input id="token-input" class="grow input" type="password" bind:value={tokenInput} oninput={() => (lacking = [])} autocomplete="off" placeholder="c3hub_…" />
      <Button type="submit" icon="box-arrow-in-right" disabled={checking}>{t({ de: "Verbinden", en: "Connect" })}</Button>
    </form>

    <div aria-live="polite" class="stack">
      {#if checking}<p class="muted">{t({ de: "Token wird geprüft …", en: "Checking token …" })}</p>{/if}
      {#if error}<p class="err">{error}</p>{/if}
      {#if lacking.length}
        <p class="warn">
          {t({
            de: "Dem Token fehlen Berechtigungen, ein Teil der App geht damit nicht. Am besten legst du im Hub einen neuen an. Es fehlt:",
            en: "The token lacks permissions, so parts of the app will not work. It is best to create a new one in the Hub. Missing:",
          })}
          <code>{lacking.join(", ")}</code>
        </p>
        <div><Button variant="ghost" onclick={save}>{t({ de: "Trotzdem verbinden", en: "Connect anyway" })}</Button></div>
      {/if}
      {#if offline}
        <div><Button variant="ghost" onclick={save}>{t({ de: "Ungeprüft speichern", en: "Save without check" })}</Button></div>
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
    margin: var(--space-1) 0 0;
    padding-left: 1.2rem;
  }
  code {
    font-family: var(--font-mono);
    font-size: var(--fs-small);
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
