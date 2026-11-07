<!--
  Anmeldung: Die App ist nur mit API-Token der gewählten Veranstaltung nutzbar.
  Ohne Token ist das der einzige Menüeintrag (App.svelte). Ersetzt den früheren
  Einrichtungsdialog.
-->
<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { navigate } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import EventSelect from "$lib/ui/EventSelect.svelte";
  import HubLogo from "$lib/ui/HubLogo.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import TokenForm from "$lib/ui/TokenForm.svelte";

  const event = $derived(getEvent(settings.eventId));
</script>

<PageHeader title={t({ de: "Anmelden", en: "Log in" })} />

<div class="stack">
  <div class="event">
    <HubLogo eventId={event.id} alt={hubMeta.conference?.name ?? event.name} height="3.75rem">
      {#snippet fallback()}<p class="name">{event.name}</p>{/snippet}
    </HubLogo>
    {#if event.motto}<p class="muted">{event.motto}</p>{/if}
  </div>

  <section class="card stack" aria-labelledby="login-token">
    <h2 id="login-token">{t({ de: `Mit dem ${event.name}-Hub verbinden`, en: `Connect to the ${event.name} Hub` })}</h2>
    {#key event.id}
      <TokenForm onsaved={(ok) => ok && navigate("home")} />
    {/key}
  </section>

  <section class="card stack" aria-labelledby="login-event">
    <h2 id="login-event">{t({ de: "Andere Veranstaltung", en: "Other event" })}</h2>
    <p class="small muted">
      {t({
        de: "Jede Veranstaltung hat ihren eigenen Hub und braucht einen eigenen Token.",
        en: "Every event has its own Hub and needs its own token.",
      })}
    </p>
    <EventSelect />
  </section>
</div>

<style>
  .card {
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    padding: var(--space-3);
  }
  h2,
  p {
    margin: 0;
  }
  .event {
    display: grid;
    gap: var(--space-1);
  }
  .name {
    font-family: var(--font-heading);
    font-weight: var(--fw-heading);
    font-size: 1.8rem;
    color: var(--c-primary);
  }
</style>
