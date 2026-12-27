<!--
  Einrichtung in Schritten, in einfacher Sprache. Die App ist nur mit Hub-Konto nutzbar.

  1. Willkommen: Konto vorhanden? → Verbinden, sonst → Konto anlegen (Hub-Registrierung)
  2. Verbinden: API-Token im Hub anlegen und hier einfügen (TokenForm)

  #/login/renew: neu verbinden, wenn der Token abläuft (man ist noch angemeldet)
-->
<script lang="ts">
  import { tick, untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { navigate, replaceRoute } from "$lib/core/router.svelte";
  import { loggedIn, settings } from "$lib/core/settings.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import { openExternal } from "$lib/hub/web";
  import Button from "$lib/ui/Button.svelte";
  import EventSelect from "$lib/ui/EventSelect.svelte";
  import HubLogo from "$lib/ui/HubLogo.svelte";
  import TokenForm from "$lib/ui/TokenForm.svelte";
  import SetupArt from "./SetupArt.svelte";

  let { params }: { params: string[] } = $props();

  type Step = "welcome" | "account" | "connect";
  const event = $derived(getEvent(settings.eventId));
  const links = $derived(hubLinks(event, settings.lang));

  const renew = untrack(() => params[0] === "renew");
  // Schon angemeldet und mit „Zurück“ hierher geraten
  if (untrack(() => loggedIn() && !renew)) replaceRoute("home");
  let step = $state<Step>(renew ? "connect" : "welcome");
  let heading: HTMLHeadingElement | undefined = $state();

  async function go(next: Step) {
    step = next;
    await tick();
    heading?.focus();
  }
</script>

<div class="stack setup">
  <div class="event">
    <HubLogo eventId={event.id} alt={hubMeta.conference?.name ?? event.name} height="3rem">
      {#snippet fallback()}<p class="name">{event.name}</p>{/snippet}
    </HubLogo>
  </div>

  <p class="progress small muted">{t({ de: `Schritt ${step === "connect" ? 2 : 1} von 2`, en: `Step ${step === "connect" ? 2 : 1} of 2` })}</p>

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
        de: "Dafür verbindest du die App einmal mit deinem Hub-Konto. Das dauert etwa zwei Minuten.",
        en: "For that, you connect the app once with your Hub account. It takes about two minutes.",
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
  {:else}
    <h1 tabindex="-1" bind:this={heading}>{t({ de: "Mit dem Hub verbinden", en: "Connect to the Hub" })}</h1>
    <SetupArt kind="connect" />
    <p>{t({ de: "Die App braucht einen API-Token. Das ist ein Schlüssel zu deinem Konto. So geht’s:", en: "The app needs an API token. It is a key to your account. Here’s how:" })}</p>
    {#key event.id}
      <TokenForm compact replace onsaved={(ok) => ok && navigate("home")} />
    {/key}
    {#if !renew}
      <div class="actions">
        <Button variant="ghost" icon="arrow-left" onclick={() => go("welcome")}>{t({ de: "Zurück", en: "Back" })}</Button>
      </div>
    {/if}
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
  .other summary {
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    cursor: pointer;
    color: var(--c-text-muted);
  }
</style>
