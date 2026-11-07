<!-- Start: Veranstaltung und die zwei häufigsten Aktionen. Alles andere steht im Menü. -->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { getModules } from "$lib/core/registry";
  import { navigate } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { openHubPage } from "$lib/hub/web";
  import Button from "$lib/ui/Button.svelte";

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();

  const event = $derived(getEvent(settings.eventId));
  const schedule = $derived(getModules(event.id).find((m) => m.id === "schedule"));

  const fmt = (d: string) =>
    new Date(d + "T12:00:00").toLocaleDateString(settings.lang === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "long" });
</script>

<section class="hero">
  <p class="eyebrow">{event.name}</p>
  <h1 tabindex="-1">{event.motto ?? event.name}</h1>
  <p class="muted">{fmt(event.start)} – {fmt(event.end)} {event.start.slice(0, 4)}</p>
</section>

<div class="actions">
  <Button icon="qr-code-scan" onclick={() => navigate("badges", "scan")}>{t({ de: "Badge scannen", en: "Scan badge" })}</Button>
  {#if schedule}
    <Button
      variant="ghost"
      icon="calendar-week"
      onclick={() => (schedule.kind === "web" ? openHubPage(schedule.url(event, settings.lang)) : navigate("schedule"))}
    >
      {t({ de: "Fahrplan", en: "Schedule" })}
    </Button>
  {/if}
</div>

<style>
  .hero {
    padding: var(--space-5) 0 var(--space-4);
  }
  .eyebrow {
    margin: 0;
    color: var(--c-primary);
    font-family: var(--font-heading);
    font-weight: var(--fw-heading);
    font-size: 1.4rem;
    letter-spacing: 0.06em;
  }
  h1 {
    font-size: calc(var(--fs-h1) * 1.3);
    margin: var(--space-1) 0 var(--space-2);
  }
  .actions {
    display: grid;
    gap: var(--space-2);
    max-width: 360px;
  }
</style>
