<!--
  Leiste am unteren Rand: „Favorit entfernt … Rückgängig“ (undo.svelte.ts). Verschwindet von selbst,
  aber nicht, solange man sie berührt oder der Fokus darauf liegt.
-->
<script lang="ts">
  import { t } from "$lib/core/i18n";
  import Icon from "./Icon.svelte";
  import { dropUndo, undo } from "./undo.svelte";

  const SHOWN_MS = 8000;
  let held = $state(false);

  $effect(() => {
    const now = undo.current;
    if (!now || held) return;
    const timer = setTimeout(() => dropUndo(now.key), SHOWN_MS);
    return () => clearTimeout(timer);
  });
  // Mit der Leiste verschwindet auch, was sie festgehalten hat
  $effect(() => {
    if (!undo.current) held = false;
  });

  function run() {
    const now = undo.current;
    dropUndo();
    void now?.run();
  }
</script>

<!-- Der Bereich ist immer da, sonst lesen Screenreader neue Meldungen nicht vor -->
<div class="area" role="status">
  {#if undo.current}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="bar" onpointerenter={() => (held = true)} onpointerleave={() => (held = false)} onfocusin={() => (held = true)} onfocusout={() => (held = false)}>
      <span class="text"><span class="small muted">{t({ de: "Favorit entfernt", en: "Favourite removed" })}</span> <bdi>{undo.current.title}</bdi></span>
      <button class="undo" onclick={run}><Icon name="arrow-counterclockwise" /> {t({ de: "Rückgängig", en: "Undo" })}</button>
      <button class="close" aria-label={t({ de: "Hinweis schließen", en: "Dismiss" })} onclick={() => dropUndo()}><Icon name="x-lg" /></button>
    </div>
  {/if}
</div>

<style>
  .area {
    position: fixed;
    z-index: 25; /* unter der oberen Leiste und dem Menü */
    inset: auto 0 calc(var(--space-3) + env(safe-area-inset-bottom));
    display: flex;
    justify-content: center;
    padding: 0 var(--space-3);
    pointer-events: none;
  }
  .bar {
    pointer-events: auto;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0 var(--space-2);
    width: min(32rem, 100%);
    padding: var(--space-1) var(--space-1) var(--space-1) var(--space-3);
    background: var(--c-surface-2);
    border: 1px solid var(--c-secondary);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
  }
  .text {
    flex: 1 1 8rem;
    min-width: 0;
    display: grid;
    padding-block: var(--space-1);
  }
  bdi {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--c-text-strong);
  }
  button {
    min-width: 2.75rem;
    min-height: 2.75rem;
    background: none;
    border: 0;
    border-radius: var(--radius);
    color: var(--c-text);
    cursor: pointer;
  }
  .undo {
    padding: 0 var(--space-2);
    color: var(--c-link);
    font-weight: 700;
  }
  @media (min-width: 900px) {
    .area {
      left: 16.25rem;
    }
  }
</style>
