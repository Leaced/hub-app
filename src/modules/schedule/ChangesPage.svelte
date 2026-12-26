<!--
  Änderungen am Fahrplan (#/schedule/changes, nur Favoriten: #/schedule/changes/favorites).
  Neu = grün, geändert = orange (alter Wert durchgestrichen daneben), entfallen = rot und
  durchgestrichen. Die Art steht immer auch als Wort dabei, nicht nur als Farbe.
-->
<script module lang="ts">
  /** Zustand der Seite für die Rückkehr aus einem Eintrag: sonst wäre inzwischen alles „früher“ */
  const last = { eventId: "", seenBefore: 0, kind: "", onlyFav: false };
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { cameBack } from "$lib/core/scroll";
  import { settings } from "$lib/core/settings.svelte";
  import { hubMeta } from "$lib/hub/meta.svelte";
  import { isFavorite } from "$lib/notify/popup.svelte";
  import { changedFields, countKinds, type Change, type Kind, type Snapshot } from "$lib/schedule/changes";
  import { changeLog, loadChanges, markSeen } from "$lib/schedule/changes.svelte";
  import { favorites, favoritesEnabled, loadFavorites, loadSchedule, scheduleState } from "$lib/schedule/sync.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import PullToRefresh from "$lib/ui/PullToRefresh.svelte";
  import Spinner from "$lib/ui/Spinner.svelte";
  import FavoriteButton from "./FavoriteButton.svelte";
  import { longDate, shortDay, time } from "./format";
  import { view } from "./view.svelte";

  let { favoritesOnly }: { favoritesOnly: boolean } = $props();

  const eventId = $derived(getEvent(settings.eventId).id);
  const tz = $derived(scheduleState.schedule?.timeZone ?? "Europe/Berlin");

  /** Bis hierhin war beim Öffnen alles angesehen – trennt „neu für dich“ von früheren Änderungen */
  let seenBefore = $state(0);
  let ready = $state(false);

  // Beim Öffnen immer nachladen: Die Hintergrundprüfung kann Änderungen gemeldet haben, die
  // die App selbst noch nicht kennt. Unverändert = kaum Datenverkehr (ETag).
  const refresh = () => Promise.all([loadSchedule(eventId, true), loadFavorites(eventId)]);
  $effect(() => {
    const id = eventId;
    untrack(() => {
      ready = false;
      void loadChanges(id).then(() => {
        if (id !== eventId) return;
        const returning = cameBack() && last.eventId === id;
        seenBefore = returning ? last.seenBefore : changeLog.seenAt;
        if (returning) {
          kind = last.kind as "" | Kind;
          onlyFav = last.onlyFav;
        }
        ready = true;
        if (!returning) void refresh();
      });
    });
  });
  // App über eine Benachrichtigung zurückgeholt, während diese Seite schon offen war
  $effect(() => {
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  });
  // Was gezeigt wird, gilt als angesehen – auch, was während des Lesens dazukommt
  $effect(() => {
    if (!ready || changeLog.eventId !== eventId || document.visibilityState !== "visible") return;
    if (Object.values(changeLog.changes).some((c) => c.at > changeLog.seenAt)) untrack(() => void markSeen());
  });

  let kind = $state<"" | Kind>("");
  // svelte-ignore state_referenced_locally
  let onlyFav = $state(favoritesOnly);
  $effect(() => {
    onlyFav = favoritesOnly;
  });

  $effect(() => {
    if (ready) Object.assign(last, { eventId, seenBefore, kind, onlyFav });
  });

  const KINDS: Record<Kind, { icon: string; label: { de: string; en: string } }> = {
    new: { icon: "plus-circle-fill", label: { de: "Neu", en: "New" } },
    changed: { icon: "pencil-fill", label: { de: "Geändert", en: "Changed" } },
    removed: { icon: "x-circle-fill", label: { de: "Entfällt", en: "Cancelled" } },
  };

  const all = $derived(ready && changeLog.eventId === eventId ? Object.values(changeLog.changes) : []);
  const base = $derived(onlyFav ? all.filter(isFavorite) : all);
  const counts = $derived(countKinds(base));
  const startOf = (c: Change) => (c.now ?? c.old)!.startMs;
  const shown = $derived(base.filter((c) => !kind || c.kind === kind).sort((a, b) => startOf(a) - startOf(b)));

  interface Block {
    id: string;
    title: string;
    days: { label: string; items: Change[] }[];
  }
  function byDay(list: Change[]): Block["days"] {
    const out: Block["days"] = [];
    for (const c of list) {
      const label = longDate(startOf(c), tz);
      const last = out[out.length - 1];
      if (last?.label === label) last.items.push(c);
      else out.push({ label, items: [c] });
    }
    return out;
  }
  const blocks = $derived.by((): Block[] => {
    const fresh = shown.filter((c) => c.at > seenBefore);
    const older = shown.filter((c) => c.at <= seenBefore);
    return [
      { id: "fresh", title: t({ de: "Seit dem letzten Ansehen", en: "Since you last looked" }), days: byDay(fresh) },
      { id: "older", title: t({ de: "Frühere Änderungen", en: "Earlier changes" }), days: byDay(older) },
    ].filter((b) => b.days.length);
  });

  const place = (s: Snapshot) =>
    s.room || (s.roomId && hubMeta.rooms.find((r) => r.id === s.roomId)?.name) || s.location || t({ de: "ohne Raum", en: "no room" });
  const sameDay = (a: Snapshot, b: Snapshot) => shortDay(a.startMs, tz) === shortDay(b.startMs, tz);
  /** Uhrzeit; mit Tag, wenn der Eintrag auf einen anderen Tag gerückt ist */
  const when = (s: Snapshot, other?: Snapshot) =>
    `${other && !sameDay(s, other) ? shortDay(s.startMs, tz) + " " : ""}${time(s.startMs, tz)}–${time(s.endMs, tz)}`;
</script>

{#snippet value(changed: boolean, before: string, after: string)}
  {#if changed}
    <span class="sr-only">{t({ de: "bisher", en: "previously" })}</span><del>{before}</del>
    <span class="sr-only">{t({ de: "jetzt", en: "now" })}</span><ins>{after}</ins>
  {:else}{after}{/if}
{/snippet}

<PageHeader title={t({ de: "Änderungen", en: "Changes" })} back={view.entry ? href("schedule", view.entry) : href("schedule")} />

<PullToRefresh onrefresh={refresh}>
  {#if scheduleState.error}
    <p class="error small" role="alert">{t({ de: "Aktualisieren fehlgeschlagen:", en: "Update failed:" })} {scheduleState.error}</p>
  {/if}

  {#if all.length}
    <div class="chips" role="group" aria-label={t({ de: "Anzeigen", en: "Show" })}>
      <button class="chip" aria-pressed={kind === ""} onclick={() => (kind = "")}>{t({ de: "Alle", en: "All" })} {base.length}</button>
      {#each Object.entries(KINDS) as [k, d] (k)}
        <button class="chip" aria-pressed={kind === k} onclick={() => (kind = kind === k ? "" : (k as Kind))}>
          <span class="mark {k}"><Icon name={d.icon} /></span>
          {t(d.label)} {counts[k as Kind]}
        </button>
      {/each}
      {#if favoritesEnabled()}
        <button class="chip" aria-pressed={onlyFav} onclick={() => (onlyFav = !onlyFav)}>
          <Icon name={onlyFav ? "star-fill" : "star"} />
          {t({ de: "Favoriten", en: "Favourites" })}
        </button>
      {/if}
    </div>
  {/if}

  {#if scheduleState.loading && !shown.length}
    <div class="center"><Spinner label={t({ de: "Fahrplan wird geladen …", en: "Loading schedule …" })} /></div>
  {:else if !shown.length}
    <p class="muted" role="status">
      {all.length ? t({ de: "Keine passenden Änderungen.", en: "No matching changes." }) : t({ de: "Keine Änderungen am Fahrplan.", en: "No schedule changes." })}
    </p>
  {/if}

  {#each blocks as b (b.id)}
    <section aria-labelledby="ch-{b.id}">
      {#if blocks.length > 1 || b.id === "older"}<h2 id="ch-{b.id}">{b.title}</h2>{:else}<h2 id="ch-{b.id}" class="sr-only">{b.title}</h2>{/if}
      {#each b.days as d (d.label)}
        <h3>{d.label}</h3>
        <ul class="list">
          {#each d.items as c (c.guid)}
            {@const now = (c.now ?? c.old)!}
            {@const old = c.old ?? now}
            {@const fields = c.kind === "changed" ? changedFields(old, now) : []}
            <li class="item {c.kind}">
              <svelte:element this={c.kind === "removed" ? "div" : "a"} class="body" href={c.kind === "removed" ? undefined : href("schedule", "s", c.guid)}>
                <span class="kind small">
                  <Icon name={KINDS[c.kind].icon} />
                  {t(KINDS[c.kind].label)}
                  {#if isFavorite(c)}<Icon name="star-fill" label={t({ de: "Favorit", en: "Favourite" })} />{/if}
                </span>
                {#if c.kind === "removed"}
                  <del class="title">{now.title}</del>
                  <del class="small">{when(now)} · {place(now)}</del>
                {:else}
                  <span class="title">{@render value(fields.includes("title"), old.title, now.title)}</span>
                  <span class="small">
                    {@render value(fields.includes("time"), when(old, now), when(now, old))} · {@render value(fields.includes("place"), place(old), place(now))}
                  </span>
                {/if}
                {#if now.track}<span class="small muted">{now.track}</span>{/if}
              </svelte:element>
              {#if c.kind !== "removed" && favoritesEnabled() && favorites.eventId === eventId}<FavoriteButton guid={c.guid} title={now.title} />{/if}
            </li>
          {/each}
        </ul>
      {/each}
    </section>
  {/each}
</PullToRefresh>

<style>
  .error {
    color: var(--c-danger);
  }
  .center {
    display: flex;
    justify-content: center;
    padding: var(--space-5) 0;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-bottom: var(--space-3);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-height: 2.75rem;
    padding: 0 var(--space-2);
    background: var(--c-surface);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .chip[aria-pressed="true"] {
    background: var(--c-primary);
    color: var(--c-on-primary);
    border-color: var(--c-primary);
  }
  .chip[aria-pressed="true"] .mark {
    color: inherit;
  }
  section + section {
    margin-top: var(--space-5);
  }
  h2 {
    margin: 0 0 var(--space-2);
  }
  h3 {
    margin: var(--space-3) 0 var(--space-2);
    font-family: var(--font-mono);
    font-size: 1rem;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }
  .new {
    --mark: var(--c-added);
  }
  .changed {
    --mark: var(--c-changed);
  }
  .removed {
    --mark: var(--c-removed);
  }
  .mark {
    color: var(--mark);
  }
  .item {
    display: flex;
    align-items: flex-start;
    background: color-mix(in srgb, var(--mark) 8%, var(--c-surface));
    border: 1px solid var(--c-border);
    border-left: 4px solid var(--mark);
    border-radius: var(--radius);
  }
  .body {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 2px;
    padding: var(--space-2) var(--space-3);
    color: var(--c-text);
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .kind {
    color: var(--mark);
    font-weight: 700;
  }
  .title {
    font-weight: 700;
    color: var(--c-text-strong);
  }
  .new .title {
    color: var(--mark);
  }
  .removed del {
    color: var(--mark);
  }
  .changed del {
    color: var(--c-text-muted);
    font-weight: 400;
  }
  ins {
    color: var(--mark);
    font-weight: 700;
    text-decoration: none;
  }
</style>
