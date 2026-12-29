<!--
  Menü, das von unten aufklappt (Filter von Fahrplan und Tauschbörsen). Natives <dialog>:
  Fokusführung und Escape bringt der Browser mit. Änderungen darin wirken sofort; der Knopf unten
  zeigt, wie viele Einträge übrig bleiben.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "$lib/core/i18n";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";

  let { open = $bindable(), count, onreset, children }: { open: boolean; count: number; onreset: () => void; children: Snippet } = $props();
  const uid = $props.id();

  let dialog: HTMLDialogElement | undefined = $state();
  $effect(() => {
    if (open && !dialog?.open) dialog?.showModal();
    else if (!open && dialog?.open) dialog.close();
  });
</script>

<dialog bind:this={dialog} aria-labelledby={uid} onclose={() => (open = false)} onclick={(e) => e.target === dialog && (open = false)}>
  <div class="sheet">
    <header>
      <h2 id={uid}>Filter</h2>
      <button class="icon-button" aria-label={t({ de: "Filter schließen", en: "Close filters" })} onclick={() => (open = false)}><Icon name="x-lg" /></button>
    </header>
    <div class="body">{@render children()}</div>
    <footer>
      <Button variant="ghost" onclick={onreset}>{t({ de: "Zurücksetzen", en: "Reset" })}</Button>
      <div class="grow" aria-live="polite">
        <Button onclick={() => (open = false)}>{t({ de: `Zeigen (${count})`, en: `Show (${count})` })}</Button>
      </div>
    </footer>
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 40rem;
    max-height: 85dvh;
    margin: auto auto 0;
    overflow: hidden;
    border-bottom: 0;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  }
  dialog[open] {
    animation: up 160ms ease-out;
  }
  @keyframes up {
    from {
      transform: translateY(2rem);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    dialog[open] {
      animation: none;
    }
  }
  .sheet {
    display: flex;
    flex-direction: column;
    max-height: 85dvh;
  }
  header,
  footer {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
  }
  header {
    justify-content: space-between;
    border-bottom: 1px solid var(--c-border);
  }
  footer {
    flex-wrap: wrap; /* große Schrift */
    border-top: 1px solid var(--c-border);
    padding-bottom: calc(var(--space-2) + env(safe-area-inset-bottom));
  }
  footer .grow {
    display: grid;
  }
  h2 {
    margin: 0;
  }
  /* Überschriften der Gruppen */
  .body :global(h3) {
    margin: 0 0 var(--space-2);
    font-family: var(--font-body);
    font-size: var(--fs-base);
    font-weight: 700;
    color: var(--c-category);
  }
  .body {
    overflow-y: auto;
    overscroll-behavior: contain;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
    padding: var(--space-3);
  }
</style>
