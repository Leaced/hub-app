<!--
  „Livestream“: öffnet den Raum auf streaming.media.ccc.de. Erscheint nur, wenn dort gerade
  gestreamt wird und der Raum eindeutig zugeordnet ist (streamLink in $lib/media/media.ts).
-->
<script lang="ts">
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { settings } from "$lib/core/settings.svelte";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import { openExternal } from "$lib/hub/web";
  import { loadLive, streamLink, type LiveConference } from "$lib/media/media";
  import Button from "./Button.svelte";

  let { roomId, name }: { roomId?: string; name: string } = $props();

  const eventId = $derived(getEvent(settings.eventId).id);
  let conf = $state.raw<LiveConference | null>(null);
  $effect(() => {
    const id = eventId;
    conf = null;
    loadLive(id).then(
      (c) => id === eventId && (conf = c),
      () => {},
    );
  });
  const same = (n: string) => n.trim().toLowerCase() === name.trim().toLowerCase();
  const url = $derived(
    conf?.streaming ? streamLink(conf.rooms, { id: roomId, name, ambiguous: hubMeta.rooms.filter((r) => same(r.name)).length > 1 }) : "",
  );
</script>

{#if url}
  <div><Button icon="broadcast" onclick={() => openExternal(url)}>{t({ de: "Livestream", en: "Live stream" })}</Button></div>
{/if}
