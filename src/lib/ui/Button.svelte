<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";

  let {
    variant = "primary",
    icon,
    type = "button",
    disabled = false,
    onclick,
    children,
  }: {
    variant?: "primary" | "secondary" | "ghost" | "danger";
    icon?: string;
    type?: "button" | "submit";
    disabled?: boolean;
    onclick?: (e: MouseEvent) => void;
    children?: Snippet;
  } = $props();
</script>

<button class="btn {variant}" {type} {disabled} {onclick}>
  {#if icon}<Icon name={icon} />{/if}
  {#if children}<span>{@render children()}</span>{/if}
</button>

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: 0 var(--space-4);
    border-radius: var(--radius);
    border: 1px solid transparent;
    cursor: pointer;
    font-weight: 600;
  }
  .btn span {
    min-width: 0;
  }
  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .primary {
    background: var(--c-primary);
    color: var(--c-on-primary);
  }
  .secondary {
    background: var(--c-secondary);
    color: var(--c-on-secondary);
  }
  .ghost {
    background: transparent;
    border-color: var(--c-border);
    color: var(--c-text);
  }
  .danger {
    background: var(--c-danger);
    color: #fff;
  }
</style>
