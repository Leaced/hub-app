<!--
  Herunterziehen zum Aktualisieren. Greift nur, wenn Seite und alle scrollbaren Bereiche unter
  dem Finger ganz oben stehen. Für Tastatur und Screenreader gibt es denselben Vorgang als
  Knopf (sichtbar, sobald er den Fokus hat).
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "$lib/core/i18n";
  import Icon from "./Icon.svelte";
  import Spinner from "./Spinner.svelte";

  let { onrefresh, children }: { onrefresh: () => Promise<unknown>; children: Snippet } = $props();

  /** Zugstrecke in px, ab der losgelassen aktualisiert wird */
  const TRIGGER = 64;
  const MAX = 96;

  let root: HTMLElement | undefined = $state();
  let pull = $state(0);
  let busy = $state(false);

  async function refresh() {
    if (busy) return;
    busy = true;
    try {
      await onrefresh();
    } catch {
      /* Fehler zeigt die Seite selbst */
    } finally {
      busy = false;
    }
  }

  function atTop(from: EventTarget | null): boolean {
    if (window.scrollY > 0) return false;
    for (let el = from as Element | null; el && el !== root; el = el.parentElement) if (el.scrollTop > 0) return false;
    return true;
  }

  $effect(() => {
    const el = root;
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let state: "idle" | "maybe" | "pulling" = "idle";

    const start = (e: TouchEvent) => {
      state = !busy && e.touches.length === 1 && atTop(e.target) ? "maybe" : "idle";
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    };
    const move = (e: TouchEvent) => {
      if (state === "idle") return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (state === "maybe") {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        // seitlich oder nach oben → normales Scrollen
        state = dy > Math.abs(dx) && e.touches.length === 1 ? "pulling" : "idle";
        if (state === "idle") return;
      }
      if (e.cancelable) e.preventDefault();
      pull = Math.min(MAX, Math.max(0, dy * 0.5));
    };
    const end = (e: TouchEvent) => {
      const go = state === "pulling" && e.type === "touchend" && pull >= TRIGGER;
      state = "idle";
      pull = 0;
      if (go) void refresh();
    };
    el.addEventListener("touchstart", start, { passive: true });
    // nicht passiv: Beim Ziehen darf die Seite nicht mitscrollen
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  });
</script>

<div bind:this={root}>
  <button class="manual" disabled={busy} onclick={refresh}>{t({ de: "Aktualisieren", en: "Refresh" })}</button>
  <div class="indicator" class:busy class:ready={pull >= TRIGGER} style:height={busy ? "3rem" : `${pull}px`} aria-hidden="true">
    {#if busy}<Spinner size={24} />{:else if pull > 8}<Icon name="arrow-down" />{/if}
  </div>
  <p class="sr-only" role="status">{busy ? t({ de: "Wird aktualisiert …", en: "Refreshing …" }) : ""}</p>
  {@render children()}
</div>

<style>
  .indicator {
    display: grid;
    place-items: center;
    overflow: hidden;
    color: var(--c-primary);
    font-size: 1.4rem;
  }
  .indicator :global(.bi) {
    transition: transform 150ms;
  }
  .ready :global(.bi) {
    transform: rotate(180deg);
  }
  .manual {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    border: 0;
    background: var(--c-primary);
    color: var(--c-on-primary);
  }
  .manual:focus-visible {
    position: static;
    width: auto;
    height: auto;
    min-height: 2.75rem;
    margin-bottom: var(--space-2);
    padding: 0 var(--space-4);
    clip-path: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .indicator :global(.bi) {
      transition: none;
    }
  }
</style>
