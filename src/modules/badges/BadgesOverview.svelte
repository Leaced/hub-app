<script module lang="ts">
  /** Suche und Kategorie bleiben erhalten, wenn man aus einem Badge zurückkommt (category: Slug, "" = alle) */
  const view = $state({ query: "", category: "" });
</script>

<script lang="ts">
  import { listAssemblies, listBadges, listMyBadges, redeemBadge } from "$lib/api/hub";
  import { ApiError } from "$lib/api/client";
  import type { Badge, BadgeCategory } from "$lib/api/types";
  import { allowedHubHosts, getEvent, getEvents } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href, replaceRoute } from "$lib/core/router.svelte";
  import { cameBack } from "$lib/core/scroll";
  import { settings } from "$lib/core/settings.svelte";
  import { extractRedeemToken, linkEvent } from "$lib/hub/redeem";
  import { nativeAvailable, nativeCall } from "$lib/native/bridge";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import BadgeTile from "./BadgeTile.svelte";
  import CameraHint from "./CameraHint.svelte";
  import ManageBadges from "./ManageBadges.svelte";
  import QrScanner from "./QrScanner.svelte";
  import { scannerAvailable } from "./scanner";
  import Spinner from "$lib/ui/Spinner.svelte";

  let { params }: { params: string[] } = $props();
  let tab = $derived(params[0] === "all" ? "all" : params[0] === "manage" ? "manage" : "mine");
  // #/badges/scan öffnet direkt den Scanner (z. B. von der Startseite)
  if (!cameBack()) Object.assign(view, { query: "", category: "" });
  let pasted = $state("");
  let message = $state<{ kind: "ok" | "error"; text: string } | null>(null);
  let busy = $state(false);
  let reloadKey = $state(0);
  let canScan = $state(false);
  scannerAvailable().then((v) => (canScan = v));

  /** Namen der Assemblies sind Beiwerk für die Suche: ohne sie erscheint die Liste trotzdem */
  async function load(own: boolean) {
    const [badges, mine, assemblies] = await Promise.all([own ? listMyBadges() : listBadges(), listMyBadges().catch(() => []), listAssemblies().catch(() => [])]);
    return { badges, mine: new Set(mine.map((b) => b.id)), names: new Map(assemblies.map((a) => [a.id, a.name])) };
  }

  function categoriesOf(list: Badge[]): { c: BadgeCategory; count: number }[] {
    const out = new Map<string, { c: BadgeCategory; count: number }>();
    for (const { category: c } of list) {
      if (!c?.slug) continue;
      const entry = out.get(c.slug);
      if (entry) entry.count++;
      else out.set(c.slug, { c, count: 1 });
    }
    return [...out.values()].sort((a, b) => b.count - a.count || a.c.name.localeCompare(b.c.name));
  }

  function matches(b: Badge, names: Map<string, string>): boolean {
    const words = view.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const hay = [b.name, b.location, b.category?.name, names.get(b.assembly_id), pickTranslated(b.description)].filter(Boolean).join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  }

  async function handleInput(raw: string) {
    message = null;
    const token = extractRedeemToken(raw, allowedHubHosts());
    if (!token) {
      message = { kind: "error", text: t({ de: "Das ist kein Badge-Code des Hubs.", en: "This is not a Hub badge code." }) };
      return;
    }
    const from = linkEvent(raw, getEvents());
    const event = getEvent(settings.eventId);
    if (from && from.id !== event.id) {
      message = {
        kind: "error",
        text: t({ de: `Dieser Code gehört zu ${from.name}, gewählt ist ${event.name}.`, en: `This code belongs to ${from.name}, but ${event.name} is selected.` }),
      };
      return;
    }
    busy = true;
    try {
      const awarded = await redeemBadge(token);
      message = awarded
        ? { kind: "ok", text: t({ de: "Badge eingesammelt! 🎉", en: "Badge collected! 🎉" }) }
        : { kind: "ok", text: t({ de: "Dieses Badge hast du schon.", en: "You already have this badge." }) };
      pasted = "";
      reloadKey++;
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      const text =
        status === 404
          ? t({ de: "Unbekannter Code.", en: "Unknown code." })
          : status === 412
            ? t({ de: "Code nicht (mehr) gültig.", en: "Code not valid (anymore)." })
            : status === 401 || status === 403
              ? t({ de: "Token ungültig oder ohne Scope „interact“.", en: "Token invalid or missing scope “interact”." })
              : e instanceof Error
                ? e.message
                : String(e);
      message = { kind: "error", text };
    } finally {
      busy = false;
    }
  }

  // Mit einer Kamera-App gescannt (#/badges/link, BadgeLink.kt). Solche Links kann jede Webseite
  // öffnen, deshalb erst nachfragen.
  let offered = $state("");
  let offer: HTMLElement | undefined = $state();
  $effect(() => {
    if (params[0] === "link") replaceRoute("badges");
    // Auch ohne die Adresse nachsehen: Wer beim Scannen noch nicht angemeldet war, kommt später hierher
    if (!nativeAvailable()) return;
    void nativeCall<string>("takeBadge")
      .catch(() => "")
      .then((link) => {
        if (!link) return;
        message = null;
        offered = link;
      });
  });
  $effect(() => offer?.focus());
  function collect() {
    const link = offered;
    offered = "";
    void handleInput(link);
  }

  let scanning = $state(false);
  $effect(() => {
    if (params[0] === "scan" && canScan) {
      scanning = true;
      location.replace(href("badges"));
    }
  });
</script>

<PageHeader title={t({ de: "Badges", en: "Badges" })} />

{#if scanning}
  <QrScanner
    onclose={() => (scanning = false)}
    onresult={(content) => {
      scanning = false;
      handleInput(content);
    }}
  />
{/if}

<div class="stack">
  {#if offered}
    <section class="redeem stack" bind:this={offer} tabindex="-1" aria-labelledby="offer-title">
      <h2 id="offer-title">{t({ de: "Badge einsammeln?", en: "Collect badge?" })}</h2>
      <p>{t({ de: "Du hast einen Badge-Code gescannt.", en: "You scanned a badge code." })}</p>
      <div class="row">
        <Button icon="award" onclick={collect}>{t({ de: "Einsammeln", en: "Collect" })}</Button>
        <Button variant="ghost" onclick={() => (offered = "")}>{t({ de: "Abbrechen", en: "Cancel" })}</Button>
      </div>
    </section>
  {/if}
  <section class="redeem stack">
    {#if canScan}
      <Button icon="qr-code-scan" onclick={() => ((message = null), (scanning = true))} disabled={busy}>{t({ de: "QR-Code scannen", en: "Scan QR code" })}</Button>
    {/if}
    <form
      class="row redeem-form"
      onsubmit={(e) => {
        e.preventDefault();
        handleInput(pasted);
      }}
    >
      <input
        class="grow input"
        bind:value={pasted}
        placeholder={t({ de: "Badge-Link oder Code einfügen", en: "Paste badge link or code" })}
        autocomplete="off"
      />
      <Button type="submit" variant="ghost" icon="check2" disabled={busy || !pasted.trim()}>{t({ de: "Einlösen", en: "Redeem" })}</Button>
    </form>
    {#if busy}<Spinner label={t({ de: "Wird eingelöst …", en: "Redeeming …" })} />{/if}
    {#if message}<p class="msg {message.kind}" role="status">{message.text}</p>{/if}
    <CameraHint />
  </section>

  <nav class="tabs" aria-label="Badges">
    <a href={href("badges")} class:active={tab === "mine"} aria-current={tab === "mine" ? "page" : undefined}>{t({ de: "Meine", en: "Mine" })}</a>
    <a href={href("badges", "all")} class:active={tab === "all"} aria-current={tab === "all" ? "page" : undefined}>{t({ de: "Alle", en: "All" })}</a>
    <a href={href("badges", "manage")} class:active={tab === "manage"} aria-current={tab === "manage" ? "page" : undefined}>{t({ de: "Badge-Verwaltung", en: "Manage Badges" })}</a>
  </nav>

  {#if tab !== "manage"}
    <SearchField bind:value={view.query} placeholder={t({ de: "Name, Assembly, Ort …", en: "Name, assembly, location …" })} />
  {/if}

  {#key `${tab}-${reloadKey}-${settings.eventId}`}
    {#if tab === "manage"}
      <ManageBadges />
    {:else}
      <Async load={() => load(tab === "mine")} keep="badges-{tab}">
        {#snippet children({ badges, mine, names })}
          {@const categories = categoriesOf(badges)}
          <!-- In der anderen Liste kann es die gewählte Kategorie nicht geben -->
          {@const chosen = categories.find((x) => x.c.slug === view.category)?.c}
          {@const shown = badges.filter((b) => (!chosen || b.category?.slug === chosen.slug) && matches(b, names))}
          {#if !badges.length}
            <p class="muted">{t({ de: "Noch keine Badges.", en: "No badges yet." })}</p>
          {:else}
            {#if categories.length > 1}
              <div class="row" role="group" aria-label={t({ de: "Kategorie", en: "Category" })}>
                {#each categories as { c, count } (c.slug)}
                  <button class="chip" aria-pressed={chosen?.slug === c.slug} onclick={() => (view.category = chosen?.slug === c.slug ? "" : c.slug)}>
                    <Icon name={c.symbol || "tag"} />
                    {c.name} <span class="small">{count}</span>
                  </button>
                {/each}
              </div>
              {#if pickTranslated(chosen?.description)}<p class="muted small about">{pickTranslated(chosen?.description)}</p>{/if}
            {/if}
            <p class="muted small" role="status">{shown.length} / {badges.length}</p>
            <div class="grid">
              {#each shown as b (b.id)}<BadgeTile badge={b} owned={mine.has(b.id)} mark={tab === "all"} />{/each}
            </div>
          {/if}
        {/snippet}
      </Async>
    {/if}
  {/key}
</div>

<style>
  .redeem {
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    padding: var(--space-3);
  }
  .redeem :is(h2, p) {
    margin: 0;
  }
  .redeem:focus {
    outline: none;
  }
  .redeem-form {
    flex-wrap: nowrap;
  }
  .input {
    min-width: 0;
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    background: var(--c-bg);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  .msg {
    margin: 0;
    font-weight: 600;
  }
  .msg.ok {
    color: var(--c-success);
  }
  .msg.error {
    color: var(--c-danger);
  }
  .tabs {
    display: flex;
    gap: var(--space-2);
  }
  .tabs {
    flex-wrap: wrap;
  }
  .tabs a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    border-radius: var(--radius);
    color: var(--c-text);
    border: 1px solid var(--c-border);
  }
  .tabs a.active {
    background: var(--c-primary);
    color: var(--c-on-primary);
    border-color: var(--c-primary);
  }
  .about {
    margin: 0;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(8.75rem, 1fr));
    gap: var(--space-2);
  }
</style>
