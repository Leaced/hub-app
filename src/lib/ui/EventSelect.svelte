<!--
  Auswahl der Veranstaltung (Einstellungen, Anmeldung) mit Link zum Hinzufügen weiterer Hubs.
-->
<script lang="ts">
  import { AUTO_EVENT, getEvent, getEvents } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings, updateSettings } from "$lib/core/settings.svelte";
  import Icon from "./Icon.svelte";
</script>

<div class="field">
  <label for="event-select">{t({ de: "Veranstaltung", en: "Event" })}</label>
  <select id="event-select" value={settings.eventId} onchange={(e) => updateSettings({ eventId: e.currentTarget.value })}>
    <option value={AUTO_EVENT}>{t({ de: "Automatisch", en: "Automatic" })} ({getEvent(AUTO_EVENT).name})</option>
    {#each getEvents() as ev (ev.id)}<option value={ev.id}>{ev.name}{ev.motto ? ` – ${ev.motto}` : ""}</option>{/each}
  </select>
  <a class="small add" href={href("events")}><Icon name="plus-circle" /> {t({ de: "Veranstaltung hinzufügen oder suchen", en: "Add or find an event" })}</a>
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
  .add {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-height: 2.75rem;
  }
</style>
