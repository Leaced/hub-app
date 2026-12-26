<!--
  Aktionen einer Seite rechts in der oberen Leiste. Passen nicht alle hinein, bleibt die erste
  (wichtigste) als Symbol stehen, der Rest liegt beschriftet im Überlaufmenü (⋮).
-->
<script lang="ts">
  import { tick } from "svelte";
  import { t } from "$lib/core/i18n";
  import type { PageAction } from "./header.svelte";
  import Icon from "./Icon.svelte";

  let { items }: { items: PageAction[] } = $props();

  /** Breite in rem: Bei großer Schrift bleibt sonst kein Platz für den Titel */
  const measure = () => innerWidth / parseFloat(getComputedStyle(document.documentElement).fontSize);
  let width = $state(measure());
  /** Plätze in der Leiste, das Überlaufmenü zählt mit */
  const slots = $derived(width >= 37.5 ? 5 : width >= 19 ? 2 : 1);
  const direct = $derived(items.length <= slots ? items : items.slice(0, slots - 1));
  const rest = $derived(items.slice(direct.length));

  let root: HTMLElement | undefined = $state();
  let button: HTMLButtonElement | undefined = $state();
  let list: HTMLElement | undefined = $state();
  let open = $state(false);
  let message = $state("");
  let timer: ReturnType<typeof setTimeout> | undefined;

  const entries = () => [...(list?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];

  async function toggle() {
    open = !open;
    message = "";
    await tick();
    if (open) entries()[0]?.focus();
  }
  function close() {
    open = false;
    button?.focus();
  }

  async function run(a: PageAction) {
    if (open) close();
    const said = await Promise.resolve(a.run()).catch(() => t({ de: "Das hat nicht geklappt.", en: "That did not work." }));
    if (typeof said !== "string") return;
    message = said;
    clearTimeout(timer);
    timer = setTimeout(() => (message = ""), 2500);
  }
  $effect(() => () => clearTimeout(timer));

  function onkeydown(e: KeyboardEvent) {
    const all = entries();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1 + all.length, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) all[to % all.length]?.focus();
    else if (e.key === "Escape") close();
    else {
      if (e.key === "Tab") open = false;
      return;
    }
    e.preventDefault();
  }
</script>

<svelte:window onresize={() => (width = measure())} />
<!-- pointerdown: schließt auch, wenn daneben gescrollt oder gewischt wird -->
<svelte:document onpointerdown={(e) => open && !root?.contains(e.target as Node) && (open = false)} />

<div class="root" bind:this={root}>
  {#each direct as a (a.id)}
    <button class="icon-btn" aria-label={a.hint ? `${a.label}, ${a.hint}` : a.label} title={a.label} onclick={() => run(a)}><Icon name={a.icon} /></button>
  {/each}
  {#if rest.length}
    <button
      bind:this={button}
      class="icon-btn"
      aria-label={t({ de: "Weitere Aktionen", en: "More actions" })}
      aria-haspopup="menu"
      aria-expanded={open}
      onclick={toggle}
    >
      <Icon name="three-dots-vertical" />
    </button>
    {#if open}
      <div bind:this={list} class="menu" role="menu" tabindex="-1" aria-label={t({ de: "Weitere Aktionen", en: "More actions" })} {onkeydown}>
        {#each rest as a (a.id)}
          <button role="menuitem" tabindex="-1" onclick={() => run(a)}>
            <Icon name={a.icon} />
            <span>{a.label}{#if a.hint}<span class="small muted">{a.hint}</span>{/if}</span>
          </button>
        {/each}
      </div>
    {/if}
  {/if}
  <p class="message" role="status">{message}</p>
</div>

<style>
  .root {
    position: relative;
    display: flex;
    align-items: center;
  }
  .icon-btn {
    width: 2.75rem;
    height: 2.75rem;
    display: grid;
    place-items: center;
    background: none;
    border: 0;
    color: var(--c-text);
    font-size: 1.25rem;
    cursor: pointer;
  }
  .menu,
  .message:not(:empty) {
    position: absolute;
    top: calc(100% + var(--space-1));
    right: 0;
    background: var(--c-surface);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
  }
  .menu {
    width: max-content;
    max-width: calc(100vw - 2 * var(--space-2));
    max-height: calc(100dvh - var(--nav-height) - var(--space-4));
    overflow-y: auto;
    padding: var(--space-1) 0;
  }
  .menu button {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 3rem;
    padding: var(--space-2) var(--space-4) var(--space-2) var(--space-3);
    background: none;
    border: 0;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .menu button:is(:hover, :focus-visible) {
    background: var(--c-surface-2);
  }
  .menu button:focus-visible {
    outline-offset: -3px;
  }
  .menu :global(.bi) {
    font-size: 1.15rem;
  }
  .menu .small {
    display: block;
  }
  .message {
    margin: 0;
  }
  .message:not(:empty) {
    width: max-content;
    max-width: 16rem;
    pointer-events: none;
    padding: var(--space-2) var(--space-3);
  }
</style>
