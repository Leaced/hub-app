<!--
  Badge-Verwaltung nativ (wie /me/manage_badges/ im Hub): welche Badges noch angenommen werden
  müssen und wer welches Badge sieht. Die API kann das nur lesen – Annehmen, Ablehnen und
  Sichtbarkeit ändern geht nur im Hub („Im Hub ändern“).
-->
<script lang="ts">
  import { listAcceptedBadges, listBadgesByVisibility, listMyBadges } from "$lib/api/hub";
  import type { Badge } from "$lib/api/types";
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { settings } from "$lib/core/settings.svelte";
  import { BADGE_VISIBILITY } from "$lib/hub/labels";
  import { hubLinks } from "$lib/hub/links";
  import { openExternal } from "$lib/hub/web";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import BadgeTile from "./BadgeTile.svelte";

  const links = $derived(hubLinks(getEvent(settings.eventId), settings.lang));

  interface Overview {
    pending: Badge[];
    groups: { key: string; badges: Badge[] }[];
  }

  async function load(): Promise<Overview> {
    const keys = Object.keys(BADGE_VISIBILITY);
    const [all, accepted, ...byVis] = await Promise.all([
      listMyBadges(),
      listAcceptedBadges(),
      ...keys.map((k) => listBadgesByVisibility(k).catch(() => [] as Badge[])),
    ]);
    const acceptedIds = new Set(accepted.map((b) => b.id));
    return {
      pending: all.filter((b) => !acceptedIds.has(b.id)),
      groups: keys.map((key, i) => ({ key, badges: byVis[i].filter((b) => acceptedIds.has(b.id)) })).filter((g) => g.badges.length),
    };
  }
</script>

<Async {load} keep="badges-visibility">
  {#snippet children(o)}
    <div class="stack">
      <div>
        <Button variant="ghost" icon="box-arrow-up-right" onclick={() => openExternal(links.manageBadges)}>
          {t({ de: "Im Hub ändern", en: "Change in the Hub" })}
        </Button>
        <p class="small muted">
          {t({
            de: "Annehmen, ablehnen und die Sichtbarkeit ändern geht nur im Hub.",
            en: "Accepting, rejecting and changing visibility is only possible in the Hub.",
          })}
        </p>
      </div>

      {#if o.pending.length}
        <section class="stack" aria-labelledby="bm-pending">
          <h2 id="bm-pending">{t({ de: "Noch nicht angenommen", en: "Not accepted yet" })} ({o.pending.length})</h2>
          <div class="grid">{#each o.pending as b (b.id)}<BadgeTile badge={b} />{/each}</div>
        </section>
      {/if}

      {#each o.groups as g (g.key)}
        <section class="stack" aria-labelledby="bm-{g.key}">
          <h2 id="bm-{g.key}">{t({ de: "Sichtbar für:", en: "Visible to:" })} {t(BADGE_VISIBILITY[g.key])} ({g.badges.length})</h2>
          <div class="grid">{#each g.badges as b (b.id)}<BadgeTile badge={b} owned />{/each}</div>
        </section>
      {:else}
        {#if !o.pending.length}<p class="muted">{t({ de: "Noch keine Badges.", en: "No badges yet." })}</p>{/if}
      {/each}
    </div>
  {/snippet}
</Async>

<style>
  h2,
  p {
    margin: 0;
  }
  h2 {
    font-size: 1rem;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 8.75rem), 1fr));
    gap: var(--space-2);
  }
</style>
