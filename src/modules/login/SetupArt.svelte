<!--
  Einfache Bilder für die Einrichtung (nur Formen und Linien, wie die Motive im Styleguide).
  Rein schmückend: aria-hidden, die Schritte sind im Text erklärt.
-->
<script lang="ts">
  let { kind }: { kind: "welcome" | "account" | "connect" | "done" } = $props();
</script>

<svg class="art" viewBox="0 0 240 96" aria-hidden="true" focusable="false">
  <!-- Telefon (App) -->
  <rect x="8" y="12" width="44" height="74" rx="6" class="line" />
  <rect x="16" y="22" width="28" height="44" class="fill-2" />
  <circle cx="30" cy="76" r="3" class="dot" />

  {#if kind === "account"}
    <!-- Person mit Plus -->
    <circle cx="190" cy="36" r="13" class="line" />
    <path d="M166 82c4-16 14-24 24-24s20 8 24 24" class="line" />
    <path d="M222 18v16M214 26h16" class="line accent" />
  {:else}
    <!-- Hub -->
    <rect x="166" y="16" width="62" height="66" class="line" />
    <path d="M176 32h42M176 46h42M176 60h26" class="line thin" />
  {/if}

  {#if kind === "connect" || kind === "done"}
    <!-- Schlüssel wandert zur App -->
    <path d="M62 49h92" class="line dash" />
    <circle cx="112" cy="49" r="9" class="line accent" />
    <path d="M121 49h16v8M131 49v6" class="line accent" />
  {:else}
    <path d="M62 49h92" class="line dash" />
  {/if}

  {#if kind === "done"}
    <path d="M22 44l6 7 12-14" class="line check" />
  {/if}
</svg>

<style>
  .art {
    display: block;
    width: min(100%, 18rem);
    height: auto;
  }
  .line {
    fill: none;
    stroke: var(--c-text);
    stroke-width: 3;
    stroke-linecap: square;
  }
  .thin {
    stroke-width: 2;
    stroke: var(--c-text-muted);
  }
  .dash {
    stroke-dasharray: 6 6;
    stroke: var(--c-text-muted);
  }
  .accent {
    stroke: var(--c-secondary);
  }
  .check {
    stroke: var(--c-on-primary);
  }
  .fill-2 {
    fill: var(--c-primary);
  }
  .dot {
    fill: var(--c-text);
  }
</style>
