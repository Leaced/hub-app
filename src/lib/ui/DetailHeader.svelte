<!--
  Kopf einer Detailseite (Vortrag, Raum, Assembly, Projekt, Profil): Titel und die Aktionen in der
  oberen Leiste. Es erscheint nur, was es gibt:
   - Livestream, wenn dort gerade gestreamt wird und der Raum eindeutig ist (findStream)
   - Aufzeichnung auf media.ccc.de
   - Weg in c3nav, wenn c3nav den Ort kennt (places: der erste Treffer zählt, z. B. Raum, sonst Assembly)
   - Teilen, „Im Hub öffnen“ und Melden, wenn es eine Hub-Seite gibt
-->
<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { settings } from "$lib/core/settings.svelte";
  import { findPlace, type C3navPlace, type PlaceHint } from "$lib/hub/c3nav";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import { openExternal } from "$lib/hub/web";
  import { findStream, loadLive, type LiveConference } from "$lib/media/media";
  import type { PageAction } from "./header.svelte";
  import { hubActions } from "./actions";
  import PageHeader from "./PageHeader.svelte";

  let {
    title,
    url = "",
    about = "",
    places = [],
    stream,
    recording = "",
    actions,
    place = $bindable(null),
  }: {
    title: string;
    /** Adresse im Hub */
    url?: string;
    /** Zeile unter dem Titel beim Teilen, z. B. Zeit und Ort */
    about?: string;
    places?: PlaceHint[];
    /** Raum, dessen Livestream passt */
    stream?: { id?: string; name: string };
    /** Adresse der Aufzeichnung */
    recording?: string;
    /** steht immer in der Leiste, z. B. der Stern */
    actions?: Snippet;
    /** gefundener Ort in c3nav */
    place?: C3navPlace | null;
  } = $props();

  const event = $derived(getEvent(settings.eventId));

  // --- c3nav: nur bei wirklich anderem Ort neu suchen, nicht bei jedem Auffrischen der Daten
  let run = 0;
  const key = $derived(JSON.stringify([event.id, settings.lang, places]));
  $effect(() => {
    void key;
    untrack(async () => {
      const id = ++run;
      place = null;
      for (const hint of places) {
        const found = await findPlace(event, settings.lang, hint).catch(() => null);
        if (id !== run) return;
        if (found) return void (place = found);
      }
    });
  });

  // --- Livestream
  let conf = $state.raw<LiveConference | null>(null);
  const wantsStream = $derived(!!stream);
  $effect(() => {
    const id = event.id;
    conf = null;
    if (!wantsStream) return;
    loadLive(id).then(
      (c) => id === event.id && (conf = c),
      () => {},
    );
  });
  const streamUrl = $derived.by(() => {
    if (!conf?.streaming || !stream) return "";
    const name = stream.name.trim().toLowerCase();
    const ambiguous = hubMeta.rooms.filter((r) => r.name.trim().toLowerCase() === name).length > 1;
    return findStream(conf.rooms, { ...stream, ambiguous })?.link ?? "";
  });

  // Reihenfolge = Wichtigkeit: Das erste steht auch auf schmalen Bildschirmen direkt in der Leiste
  const menu = $derived.by(() => {
    const out: PageAction[] = [];
    const [live, video, map] = [streamUrl, recording, place];
    if (live) out.push({ id: "live", icon: "broadcast", label: t({ de: "Livestream", en: "Live stream" }), run: () => openExternal(live) });
    if (video) out.push({ id: "video", icon: "play-circle", label: t({ de: "Aufzeichnung ansehen", en: "Watch recording" }), run: () => openExternal(video) });
    if (map)
      out.push({
        id: "c3nav",
        icon: "map",
        label: t({ de: "Weg in c3nav", en: "Find in c3nav" }),
        hint: [map.title, map.subtitle].filter(Boolean).join(" · "),
        run: () => openExternal(map.url),
      });
    if (url) out.push(...hubActions(event, url, title, about));
    return out;
  });
</script>

<PageHeader {title} detail {actions} {menu} />
