<!-- Bootstrap-Icon per Name (dieselben Namen, die der Hub für Badge-Symbole nutzt). -->
<script lang="ts">
  let { name, label = "" }: { name: string; label?: string } = $props();
</script>

<i class="bi bi-{name}" aria-hidden={label ? undefined : "true"} aria-label={label || undefined} role={label ? "img" : undefined}></i>
