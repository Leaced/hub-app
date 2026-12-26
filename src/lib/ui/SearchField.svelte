<script lang="ts">
  import Icon from "./Icon.svelte";
  let { value = $bindable(""), placeholder = "" }: { value?: string; placeholder?: string } = $props();
</script>

<label class="search">
  <Icon name="search" />
  <span class="sr-only">{placeholder}</span>
  <input type="search" bind:value {placeholder} autocomplete="off" />
</label>

<style>
  .search {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    background: var(--c-bg);
    border: 1px solid var(--c-input-border);
    border-radius: var(--radius);
    padding: 0 var(--space-3);
    min-height: 2.75rem;
  }
  input {
    flex: 1;
    background: transparent;
    border: 0;
    outline: none;
    min-height: 2.625rem;
  }
</style>
