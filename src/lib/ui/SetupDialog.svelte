<!--
  Einrichtung je Veranstaltung: erscheint beim ersten Start und nach jedem Wechsel zu einer
  Veranstaltung, für die sie noch nicht gezeigt wurde. Fragt nach dem API-Token, lässt sich
  überspringen. Natives <dialog>: Fokus bleibt im Dialog, Escape = Überspringen.
-->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { currentToken, markSetupSeen, settings } from "$lib/core/settings.svelte";
  import Button from "./Button.svelte";
  import TokenForm from "./TokenForm.svelte";

  const event = $derived(getEvent(settings.eventId));
  const needed = $derived(!settings.setupSeen.includes(event.id));

  let dialog: HTMLDialogElement | undefined = $state();
  let heading: HTMLHeadingElement | undefined = $state();

  $effect(() => {
    if (!dialog) return;
    if (needed && !dialog.open) {
      dialog.showModal();
      heading?.focus();
    } else if (!needed && dialog.open) {
      dialog.close();
    }
  });

  function finish() {
    void markSetupSeen(event.id);
  }
</script>

<dialog bind:this={dialog} aria-labelledby="setup-title" oncancel={finish}>
  <div class="stack">
    <h2 id="setup-title" tabindex="-1" bind:this={heading}>
      {t({ de: `Einrichtung: ${event.name}`, en: `Setup: ${event.name}` })}
    </h2>
    <TokenForm onsaved={(ok) => ok && finish()} />
    <div class="actions">
      <Button variant="ghost" onclick={finish}>
        {currentToken() ? t({ de: "Fertig", en: "Done" }) : t({ de: "Überspringen", en: "Skip" })}
      </Button>
    </div>
    <p class="small muted">
      {t({
        de: "Du kannst den Token jederzeit unter Einstellungen eintragen oder ändern.",
        en: "You can add or change the token in Settings at any time.",
      })}
    </p>
  </div>
</dialog>

<style>
  dialog {
    width: min(100vw - 2 * var(--space-3), 34rem);
    max-height: calc(100dvh - 2 * var(--space-4));
    overflow-y: auto;
    padding: var(--space-4);
    background: var(--c-bg);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
  }
  dialog::backdrop {
    background: rgba(0, 0, 0, 0.6);
  }
  h2 {
    margin: 0;
    font-family: var(--font-heading);
    font-size: var(--fs-h1);
  }
  .actions {
    display: flex;
    justify-content: flex-end;
  }
  p {
    margin: 0;
  }
</style>
