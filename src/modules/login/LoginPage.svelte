<!--
  Einrichtung in Schritten, in einfacher Sprache. Die App ist nur mit Hub-Konto nutzbar.

  1. Willkommen: Konto vorhanden? → Verbinden, sonst → Konto anlegen (Hub-Registrierung)
  2. Verbinden: Der Hub öffnet die Seite „API-Tokens“; hub_page.js (src-tauri) füllt das
     Formular aus. Nach „Erstellen“ kommt der Schlüssel über #/login/token/<token> zurück.
     Alternative: Schlüssel selbst einfügen (TokenForm).
  3. Bestätigen: Name aus dem Hub anzeigen, erst dann speichern.

  #/login/renew: neu verbinden, wenn der Schlüssel abläuft (man ist noch angemeldet)
-->
<script lang="ts">
  import { tick, untrack } from "svelte";
  import { ApiError } from "$lib/api/client";
  import { getMe, type Me } from "$lib/api/hub";
  import { setupMark, storeToken } from "$lib/core/account";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { navigate, replaceRoute } from "$lib/core/router.svelte";
  import { loggedIn, settings } from "$lib/core/settings.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import { openExternal, openSetup } from "$lib/hub/web";
  import Button from "$lib/ui/Button.svelte";
  import EventSelect from "$lib/ui/EventSelect.svelte";
  import HubLogo from "$lib/ui/HubLogo.svelte";
  import TokenForm from "$lib/ui/TokenForm.svelte";
  import SetupArt from "./SetupArt.svelte";

  let { params }: { params: string[] } = $props();

  type Step = "welcome" | "account" | "connect" | "manual" | "confirm";
  const event = $derived(getEvent(settings.eventId));
  const links = $derived(hubLinks(event, settings.lang));

  const renew = untrack(() => params[0] === "renew");
  // Schon angemeldet und mit „Zurück“ hierher geraten
  if (untrack(() => loggedIn() && !renew && params[0] !== "token")) replaceRoute("home");
  let step = $state<Step>(renew ? "connect" : "welcome");
  let heading: HTMLHeadingElement | undefined = $state();

  // Schlüssel aus dem Hub (#/login/token/<token>): aus der Adresse entfernen, dann prüfen
  let incoming = $state("");
  let me = $state<Me | null>(null);
  let checking = $state(false);
  let error = $state("");

  $effect(() => {
    if (params[0] !== "token" || !params[1]) return;
    const token = params[1];
    untrack(() => {
      incoming = token;
      replaceRoute("login");
      void check(token);
    });
  });

  async function check(token: string) {
    go("confirm");
    checking = true;
    error = "";
    me = null;
    try {
      me = await getMe(token);
    } catch (e) {
      error =
        e instanceof ApiError && (e.status === 401 || e.status === 403)
          ? t({ de: "Der Hub kennt diesen Schlüssel nicht. Bitte noch einmal verbinden.", en: "The Hub does not know this key. Please connect again." })
          : t({ de: "Der Hub ist gerade nicht erreichbar. Bitte später noch einmal versuchen.", en: "The Hub cannot be reached right now. Please try again later." });
    } finally {
      checking = false;
    }
  }

  async function confirm() {
    await storeToken(incoming);
    incoming = "";
    navigate("home");
  }

  async function go(next: Step) {
    step = next;
    await tick();
    heading?.focus();
  }

  const STEPS: Record<Step, number> = { welcome: 1, account: 1, connect: 2, manual: 2, confirm: 3 };
</script>

<div class="stack setup">
  <div class="event">
    <HubLogo eventId={event.id} alt={hubMeta.conference?.name ?? event.name} height="3rem">
      {#snippet fallback()}<p class="name">{event.name}</p>{/snippet}
    </HubLogo>
  </div>

  <p class="progress small muted">{t({ de: `Schritt ${STEPS[step]} von 3`, en: `Step ${STEPS[step]} of 3` })}</p>

  {#if step === "welcome"}
    <h1 tabindex="-1" bind:this={heading}>{t({ de: "Willkommen!", en: "Welcome!" })}</h1>
    <SetupArt kind="welcome" />
    <p>
      {t({
        de: `Diese App zeigt dir den Hub vom ${event.name}: Fahrplan, Assemblies, Badges und Nachrichten.`,
        en: `This app shows you the Hub of ${event.name}: schedule, assemblies, badges and messages.`,
      })}
    </p>
    <p>
      {t({
        de: "Dafür verbindest du die App einmal mit deinem Hub-Konto. Das dauert etwa eine Minute.",
        en: "For that, you connect the app once with your Hub account. It takes about a minute.",
      })}
    </p>
    <div class="actions">
      <Button icon="person-check" onclick={() => go("connect")}>{t({ de: "Ich habe ein Hub-Konto", en: "I have a Hub account" })}</Button>
      <Button variant="ghost" icon="person-plus" onclick={() => go("account")}>{t({ de: "Ich habe noch kein Konto", en: "I don't have an account yet" })}</Button>
    </div>
  {:else if step === "account"}
    <h1 tabindex="-1" bind:this={heading}>{t({ de: "Konto anlegen", en: "Create an account" })}</h1>
    <SetupArt kind="account" />
    <ol class="steps">
      <li>{t({ de: "Tippe auf „Konto im Hub anlegen“.", en: "Tap “Create account in the Hub”." })}</li>
      <li>{t({ de: "Wähle einen Namen und ein Passwort. Du brauchst eine E-Mail-Adresse.", en: "Choose a name and a password. You need an e-mail address." })}</li>
      <li>{t({ de: "Bestätige die E-Mail, die der Hub dir schickt.", en: "Confirm the e-mail the Hub sends you." })}</li>
      <li>{t({ de: "Komm hierher zurück und tippe auf „Weiter“.", en: "Come back here and tap “Next”." })}</li>
    </ol>
    <div class="actions">
      <Button icon="box-arrow-up-right" onclick={() => openExternal(links.signup)}>{t({ de: "Konto im Hub anlegen", en: "Create account in the Hub" })}</Button>
      <Button variant="ghost" icon="arrow-right" onclick={() => go("connect")}>{t({ de: "Weiter", en: "Next" })}</Button>
      <Button variant="ghost" icon="arrow-left" onclick={() => go("welcome")}>{t({ de: "Zurück", en: "Back" })}</Button>
    </div>
  {:else if step === "connect"}
    <h1 tabindex="-1" bind:this={heading}>{t({ de: "Mit dem Hub verbinden", en: "Connect to the Hub" })}</h1>
    <SetupArt kind="connect" />
    <p>{t({ de: "Die App braucht einen Schlüssel von deinem Konto. So geht's:", en: "The app needs a key from your account. Here's how:" })}</p>
    <ol class="steps">
      <li>{t({ de: "Tippe auf „Mit Hub verbinden“. Der Hub öffnet sich.", en: "Tap “Connect to Hub”. The Hub opens." })}</li>
      <li>{t({ de: "Melde dich an, falls der Hub danach fragt.", en: "Log in if the Hub asks for it." })}</li>
      <li>{t({ de: "Tippe auf den markierten Knopf. Wir haben schon alles ausgefüllt.", en: "Tap the highlighted button. We have filled in everything." })}</li>
      <li>{t({ de: "Fertig: Die App übernimmt den Schlüssel von selbst.", en: "Done: the app takes over the key by itself." })}</li>
    </ol>
    <div class="actions">
      <Button icon="link-45deg" onclick={() => openSetup(links.apiTokens + setupMark(settings.lang))}>{t({ de: "Mit Hub verbinden", en: "Connect to Hub" })}</Button>
      <Button variant="ghost" icon="key" onclick={() => go("manual")}>{t({ de: "Schlüssel selbst einfügen", en: "Paste key yourself" })}</Button>
      {#if !renew}<Button variant="ghost" icon="arrow-left" onclick={() => go("welcome")}>{t({ de: "Zurück", en: "Back" })}</Button>{/if}
    </div>
  {:else if step === "manual"}
    <h1 tabindex="-1" bind:this={heading}>{t({ de: "Schlüssel einfügen", en: "Paste key" })}</h1>
    <p class="small muted">{t({ de: "Der Schlüssel heißt im Hub „API-Token“.", en: "In the Hub, the key is called “API token”." })}</p>
    {#key event.id}
      <TokenForm compact replace onsaved={(ok) => ok && navigate("home")} />
    {/key}
    <div class="actions">
      <Button variant="ghost" icon="arrow-left" onclick={() => go("connect")}>{t({ de: "Zurück", en: "Back" })}</Button>
    </div>
  {:else}
    <h1 tabindex="-1" bind:this={heading}>{t({ de: "Fast fertig", en: "Almost done" })}</h1>
    <SetupArt kind="done" />
    <div aria-live="polite" class="stack">
      {#if checking}
        <p>{t({ de: "Der Schlüssel wird geprüft …", en: "Checking the key …" })}</p>
      {:else if me}
        <p>
          {t({ de: "Du bist im Hub angemeldet als", en: "You are logged in to the Hub as" })}
          <strong>{me.user?.display_name || me.user?.username || "?"}</strong>.
        </p>
        <p>{t({ de: "Soll die App dieses Konto benutzen?", en: "Should the app use this account?" })}</p>
        <div class="actions">
          <Button icon="check-lg" onclick={confirm}>{t({ de: "Ja, verbinden", en: "Yes, connect" })}</Button>
          <Button variant="ghost" onclick={() => ((incoming = ""), loggedIn() ? navigate("home") : go("welcome"))}>{t({ de: "Abbrechen", en: "Cancel" })}</Button>
        </div>
      {:else}
        <p class="err">{error}</p>
        <div class="actions">
          <Button icon="arrow-clockwise" onclick={() => check(incoming)}>{t({ de: "Nochmal prüfen", en: "Check again" })}</Button>
          <Button variant="ghost" onclick={() => go("connect")}>{t({ de: "Neu verbinden", en: "Connect again" })}</Button>
        </div>
      {/if}
    </div>
  {/if}

  {#if step === "welcome"}
    <details class="other">
      <summary>{t({ de: "Andere Veranstaltung", en: "Other event" })}</summary>
      <div class="stack">
        <p class="small muted">{t({ de: "Jede Veranstaltung hat ihr eigenes Hub-Konto.", en: "Every event has its own Hub account." })}</p>
        <EventSelect />
      </div>
    </details>
  {/if}
</div>

<style>
  .setup {
    max-width: 34rem;
  }
  h1,
  p {
    margin: 0;
  }
  .name {
    font-family: var(--font-heading);
    font-weight: var(--fw-heading);
    font-size: 1.8rem;
    color: var(--c-primary);
  }
  .progress {
    font-family: var(--font-mono);
  }
  .steps {
    margin: 0;
    padding-left: 1.4rem;
    display: grid;
    gap: var(--space-2);
  }
  .actions {
    display: grid;
    gap: var(--space-2);
    justify-items: start;
  }
  .err {
    color: var(--c-danger);
  }
  .other summary {
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    cursor: pointer;
    color: var(--c-text-muted);
  }
</style>
