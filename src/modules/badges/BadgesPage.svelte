<script lang="ts">
  import { listBadges, listMyBadges, redeemBadge } from "$lib/api/hub";
  import { ApiError } from "$lib/api/client";
  import type { Badge } from "$lib/api/types";
  import { allowedHubHosts, getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { currentToken, settings } from "$lib/core/settings.svelte";
  import { extractRedeemToken } from "$lib/hub/redeem";
  import { openExternal } from "$lib/hub/web";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SearchField from "$lib/ui/SearchField.svelte";
  import BadgeTile from "./BadgeTile.svelte";
  import ManageBadges from "./ManageBadges.svelte";
  import QrScanner from "./QrScanner.svelte";
  import { scannerAvailable } from "./scanner";
  import Spinner from "$lib/ui/Spinner.svelte";

  let { params }: { params: string[] } = $props();
  let tab = $derived(params[0] === "all" ? "all" : params[0] === "manage" ? "manage" : "mine");
  // #/badges/scan öffnet direkt den Scanner (z. B. von der Startseite)
  let query = $state("");
  let pasted = $state("");
  let message = $state<{ kind: "ok" | "error"; text: string } | null>(null);
  let busy = $state(false);
  let reloadKey = $state(0);
  let canScan = $state(false);
  scannerAvailable().then((v) => (canScan = v));

  const hasToken = $derived(!!currentToken());

  function filter(list: Badge[]): Badge[] {
    const q = query.trim().toLowerCase();
    return q ? list.filter((b) => (b.name + " " + (b.location ?? "")).toLowerCase().includes(q)) : list;
  }

  async function handleInput(raw: string) {
    message = null;
    const token = extractRedeemToken(raw, allowedHubHosts());
    if (!token) {
      message = { kind: "error", text: t({ de: "Das ist kein Badge-Code des Hubs.", en: "This is not a Hub badge code." }) };
      return;
    }
    if (!hasToken) {
      // Ohne API-Token: im Hub einlösen (dort ist man per Cookie angemeldet).
      openExternal(`${getEvent(settings.eventId).hubBase}/me/redeem_badge/${encodeURIComponent(token)}/`);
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
    {#if !hasToken}
      <p class="small muted">
        {t({
          de: "Ohne API-Token wird der Code im Hub eingelöst. Mit Token geht es direkt in der App –",
          en: "Without an API token, codes are redeemed in the Hub. With a token it works right in the app –",
        })}
        <a href={href("settings")}>{t({ de: "Token eintragen", en: "add token" })}</a>.
      </p>
    {/if}
  </section>

  <nav class="tabs" aria-label="Badges">
    <a href={href("badges")} class:active={tab === "mine"} aria-current={tab === "mine" ? "page" : undefined}>{t({ de: "Meine", en: "Mine" })}</a>
    <a href={href("badges", "all")} class:active={tab === "all"} aria-current={tab === "all" ? "page" : undefined}>{t({ de: "Alle", en: "All" })}</a>
    <a href={href("badges", "manage")} class:active={tab === "manage"} aria-current={tab === "manage" ? "page" : undefined}>{t({ de: "Badge-Verwaltung", en: "Manage Badges" })}</a>
  </nav>

  {#if tab !== "manage"}
    <SearchField bind:value={query} placeholder={t({ de: "Badges suchen", en: "Search badges" })} />
  {/if}

  {#key `${tab}-${reloadKey}-${settings.eventId}`}
    {#if tab === "manage"}
      <ManageBadges />
    {:else if tab === "mine" && !hasToken}
      <p class="muted">
        {t({ de: "Für deine Badges brauchst du einen API-Token.", en: "You need an API token to see your badges." })}
      </p>
      <div>
        <Button
          variant="ghost"
          icon="globe"
          onclick={() => openExternal(`${getEvent(settings.eventId).hubBase}/${settings.lang}/me/manage_badges/`)}
        >
          {t({ de: "Meine Badges im Hub", en: "My badges in the Hub" })}
        </Button>
      </div>
    {:else}
      <Async load={tab === "mine" ? listMyBadges : () => listBadges()}>
        {#snippet children(list)}
          {@const shown = filter(list)}
          {#if shown.length === 0}
            <p class="muted">{t({ de: "Noch keine Badges.", en: "No badges yet." })}</p>
          {:else}
            <p class="muted small">{shown.length}</p>
            <div class="grid">
              {#each shown as b (b.id)}<BadgeTile badge={b} owned={tab === "mine"} />{/each}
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
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(8.75rem, 1fr));
    gap: var(--space-2);
  }
</style>
