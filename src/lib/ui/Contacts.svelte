<!-- Personen hinter einer Assembly oder einem Projekt (contacts.ts). Beiwerk: Fehler und leere Listen zeigen nichts. -->
<script lang="ts">
  import { untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { loadContacts, type Contact } from "$lib/hub/contacts";

  /** url: Seite im Hub */
  let { url, label }: { url: string; label: string } = $props();
  const uid = $props.id();
  let list = $state.raw<Contact[]>([]);

  $effect(() => {
    const [event, page] = [getEvent(settings.eventId), url];
    untrack(() => {
      list = [];
      const show = (v: Contact[]) => {
        if (page === url) list = v;
      };
      loadContacts(event, page, show).then(show, () => {});
    });
  });
</script>

{#if list.length}
  <div class="labelled">
    <span class="muted" id={uid}>{label}</span>
    <ul class="comma-list" aria-labelledby={uid}>
      {#each list as c}
        <li>{#if c.route}<a href={href(c.route[0], ...c.route.slice(1))}><bdi>{c.name}</bdi></a>{:else}<bdi>{c.name}</bdi>{/if}</li>
      {/each}
    </ul>
  </div>
{/if}
