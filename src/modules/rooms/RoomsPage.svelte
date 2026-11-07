<!-- Räume (/rooms/): Liste nach Raumtyp gruppiert, wie die Raumseite des Hubs; Detail mit allen Angaben. -->
<script lang="ts">
  import { untrack } from "svelte";
  import type { Room } from "$lib/api/types";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { hubMeta, loadHubMeta } from "$lib/hub/meta.svelte";
  import { ROOM_RECORDING, ROOM_RECORDING_ICON, ROOM_TYPE } from "$lib/hub/labels";
  import Card from "$lib/ui/Card.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import RoomDetail from "./RoomDetail.svelte";

  let { params }: { params: string[] } = $props();
  let query = $state("");
  let loading = $state(false);

  const eventId = $derived(getEvent(settings.eventId).id);
  // Nur laden, wenn für diese Veranstaltung noch nichts geladen wurde. Eine leere Liste ist
  // ein gültiges Ergebnis (sonst lädt die Seite endlos neu, solange es keine Räume gibt).
  $effect(() => {
    if (hubMeta.eventId !== eventId || !hubMeta.ready) {
      const id = eventId;
      untrack(() => {
        loading = true;
        loadHubMeta(id).finally(() => (loading = false));
      });
    }
  });

  const ORDER = ["stage", "lecturehall", "workshop", "building", "outside", "online", "other"];
  const groups = $derived.by(() => {
    const q = query.trim().toLowerCase();
    const list = hubMeta.rooms.filter((r) => !q || `${r.name} ${(r.tags ?? []).join(" ")}`.toLowerCase().includes(q));
    const by = new Map<string, Room[]>();
    for (const r of list) by.set(r.room_type, [...(by.get(r.room_type) ?? []), r]);
    return [...by.entries()].sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));
  });
</script>

{#if params[0]}
  <RoomDetail id={params[0]} />
{:else}
  <PageHeader title={t({ de: "Räume", en: "Rooms" })} />
  <div class="stack">
    <SearchField bind:value={query} placeholder={t({ de: "Raum suchen", en: "Search rooms" })} />
    {#if loading && !hubMeta.rooms.length}
      <Spinner label={t({ de: "Lädt …", en: "Loading …" })} />
    {:else if !hubMeta.rooms.length}
      <p class="muted">{t({ de: "Keine Räume verfügbar.", en: "No rooms available." })}</p>
    {/if}
    {#each groups as [type, rooms] (type)}
      <section>
        <h2>{t(ROOM_TYPE[type] ?? ROOM_TYPE.other)}</h2>
        <ul class="list">
          {#each rooms as r (r.id)}
            <li>
              <Card href={href("rooms", r.id)}>
                <div class="row">
                  <strong class="grow">{r.name}</strong>
                  {#if r.is_official}<Icon name="patch-check-fill" label={t({ de: "offiziell", en: "official" })} />{/if}
                  <Icon name={ROOM_RECORDING_ICON[r.recording_state] ?? "question-circle"} label={t(ROOM_RECORDING[r.recording_state] ?? ROOM_RECORDING.unknown)} />
                </div>
                {#if r.capacity}<span class="small muted">{t({ de: "Plätze", en: "Capacity" })}: {r.capacity}</span>{/if}
              </Card>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
{/if}

<style>
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-2);
  }
</style>
