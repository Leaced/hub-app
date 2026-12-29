<!-- Veranstaltungen einer Assembly oder eines Tags: was noch kommt, darunter eingeklappt, was vorbei ist. -->
<script lang="ts">
  import { onDestroy } from "svelte";
  import { t } from "$lib/core/i18n";
  import { scheduleState } from "$lib/schedule/sync.svelte";
  import type { Session } from "$lib/schedule/types";
  import Icon from "$lib/ui/Icon.svelte";
  import SessionItem from "./SessionItem.svelte";

  let { sessions }: { sessions: Session[] } = $props();
  let now = $state(Date.now());
  const clock = setInterval(() => (now = Date.now()), 60_000);
  onDestroy(() => clearInterval(clock));

  const tz = $derived(scheduleState.schedule?.timeZone ?? "Europe/Berlin");
  const next = $derived(sessions.filter((s) => s.endMs > now));
  const past = $derived(sessions.filter((s) => s.endMs <= now));
</script>

{#if next.length}
  <ul class="list">
    {#each next as s (s.guid)}<SessionItem {s} {tz} {now} day />{/each}
  </ul>
{/if}
{#if past.length}
  <details>
    <summary><Icon name="chevron-down" /> {t({ de: "Vorbei", en: "Over" })} ({past.length})</summary>
    <ul class="list">
      {#each past as s (s.guid)}<SessionItem {s} {tz} {now} day />{/each}
    </ul>
  </details>
{/if}

<style>
  summary {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    list-style: none;
    cursor: pointer;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  details[open] > summary :global(.bi) {
    transform: rotate(180deg);
  }
</style>
