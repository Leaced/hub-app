<!--
  Bereinigtes HTML aus dem Hub (siehe $lib/hub/wiki.ts) anzeigen. Links öffnen, wenn möglich,
  die passende Seite der App; Slugs (z. B. /assembly/<slug>/) werden erst beim Antippen
  über die API aufgelöst.
-->
<script lang="ts">
  import { findIdBySlug } from "$lib/api/hub";
  import { t } from "$lib/core/i18n";
  import { navigate } from "$lib/core/router.svelte";
  import type { LinkTarget } from "$lib/hub/wiki";
  import { openExternal } from "$lib/hub/web";

  let { html }: { html: string } = $props();
  let busy = $state(false);

  let root: HTMLElement | undefined = $state();

  /** Sprungmarke innerhalb des Inhalts: hinscrollen und Fokus setzen (# gehört dem Router) */
  function jump(id: string) {
    const el = root?.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`);
    if (!el) return;
    el.tabIndex = -1;
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  }

  async function onclick(e: MouseEvent) {
    const anchor = (e.target as Element | null)?.closest?.("a[data-anchor]");
    if (anchor) {
      e.preventDefault();
      jump(anchor.getAttribute("data-anchor") ?? "");
      return;
    }
    const a = (e.target as Element | null)?.closest?.("a[data-target]");
    if (!a) return;
    let target: LinkTarget;
    try {
      target = JSON.parse(a.getAttribute("data-target") ?? "");
    } catch {
      return;
    }
    if (target.kind === "app") return; // href ist schon die App-Route
    e.preventDefault();
    const url = a.getAttribute("href") ?? "";
    if (target.kind === "external") return void openExternal(target.url);
    busy = true;
    try {
      const id = await findIdBySlug(target.type, target.slug);
      if (!id) return void openExternal(url);
      if (target.type === "events") navigate("schedule", "s", id);
      else navigate(target.type, id);
    } catch {
      openExternal(url);
    } finally {
      busy = false;
    }
  }
</script>

<!-- Inhalt ist bereinigt (nur erlaubte Elemente/Attribute), siehe sanitize() -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="hub-content" bind:this={root} {onclick} aria-busy={busy}>{@html html}</div>
{#if busy}<p class="sr-only" aria-live="polite">{t({ de: "Wird geöffnet …", en: "Opening …" })}</p>{/if}

<style>
  .hub-content {
    overflow-wrap: anywhere;
    line-height: 1.55;
  }
  /* Maße, Farben und Abstände wie .hub-markdown. Die oberste Ebene heißt hier h2 mit data-top (wiki.ts) */
  .hub-content :global(:is(h2, h3, h4, h5, h6)) {
    width: fit-content;
    max-width: 100%;
    margin: 0 0 0.5rem;
    padding: var(--headline-padding);
    background: var(--c-headline-bg);
    color: var(--c-headline);
    font-family: var(--font-heading);
    font-weight: var(--fw-heading);
    line-height: 1.2;
    letter-spacing: var(--ls-text-heading);
  }
  .hub-content :global(h2) {
    font-size: var(--fs-text-h2);
  }
  .hub-content :global(h2[data-top]) {
    padding: 0;
    background: none;
    color: var(--c-text-h1);
    font-size: var(--fs-text-h1);
  }
  .hub-content :global(h3) {
    font-size: var(--fs-text-h3);
  }
  .hub-content :global(h4) {
    font-size: var(--fs-text-h4);
  }
  .hub-content :global(h5) {
    font-size: var(--fs-text-h5);
  }
  .hub-content :global(h6) {
    font-size: var(--fs-text-h6);
  }
  .hub-content > :global(:first-child) {
    margin-top: 0;
  }
  .hub-content > :global(:last-child) {
    margin-bottom: 0;
  }
  .hub-content :global(p),
  .hub-content :global(ul),
  .hub-content :global(ol),
  .hub-content :global(blockquote),
  .hub-content :global(pre),
  .hub-content :global(table) {
    margin: 0 0 1rem;
  }
  .hub-content :global(p) {
    margin-top: 1rem;
  }
  /* Links wie im Hub nur farbig. Mit hohem Kontrast, beim Berühren und mit der Tastatur auch unterstrichen */
  .hub-content :global(a:is(:hover, :focus-visible)),
  :global([data-theme="hub-high-contrast"]) .hub-content :global(a) {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
    text-underline-offset: 0.2em;
  }
  .hub-content :global(img) {
    max-width: 100%;
    height: auto;
  }
  .hub-content :global(pre) {
    overflow-x: auto;
    padding: var(--space-2);
    background: var(--c-bg);
    font-family: var(--font-mono);
  }
  .hub-content :global(code) {
    font-family: var(--font-mono);
  }
  .hub-content :global(blockquote) {
    padding-left: var(--space-3);
    border-left: 3px solid var(--c-secondary);
  }
  /* Wiki-Seite, die es noch nicht gibt (im Hub: a.internal-nonexist) */
  .hub-content :global(a[data-missing]) {
    text-decoration-style: dashed;
    color: var(--c-text-muted);
  }
  /* Hinweiskästen (im Hub: .hub-alert) */
  .hub-content :global(aside) {
    margin: 0 0 var(--space-3);
    padding: var(--space-2) var(--space-3);
    background: var(--c-bg);
    border: 1px solid var(--c-border);
    border-left: 4px solid var(--c-secondary);
    border-radius: var(--radius);
  }
  .hub-content :global(aside[data-alert="warning"]) {
    border-left-color: var(--c-warning);
  }
  .hub-content :global(aside[data-alert="danger"]) {
    border-left-color: var(--c-danger);
  }
  .hub-content :global(aside[data-alert="success"]) {
    border-left-color: var(--c-success);
  }
  .hub-content :global(aside > :last-child) {
    margin-bottom: 0;
  }
  .hub-content :global(:is(h2, h3, h4, h5, h6)[id]) {
    scroll-margin-top: 4.5rem;
  }
  .hub-content :global(table) {
    display: block;
    overflow-x: auto;
    border-collapse: collapse;
  }
  .hub-content :global(:is(th, td)) {
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--c-border);
  }
  .hub-content :global(li) {
    margin-bottom: var(--space-1);
  }
  /* mehr Fläche zum Antippen, ohne die Zeilen auseinanderzuziehen */
  .hub-content :global(:is(li, p) a) {
    padding-block: 0.2rem;
  }
</style>
