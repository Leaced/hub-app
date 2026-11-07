<!-- Ladeanimation. Mit label für Screenreader und als sichtbarer Text. -->
<script lang="ts">
  let { label = "", size = 28 }: { label?: string; size?: number } = $props();
</script>

<div class="spinner-wrap" role="status" aria-live="polite">
  <span class="spinner" style:width="{size}px" style:height="{size}px" aria-hidden="true"></span>
  {#if label}<span class="label">{label}</span>{:else}<span class="sr-only">Lädt</span>{/if}
</div>

<style>
  .spinner-wrap {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    color: var(--c-text-muted);
  }
  .spinner {
    display: inline-block;
    border: 3px solid var(--c-border);
    border-top-color: var(--c-primary);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 2.4s;
    }
  }
</style>
