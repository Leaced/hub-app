<!--
  Persönliche Nachrichten (/messages/, Scope "messages") – wie im Hub:
  Posteingang/Postausgang, Status neu/gelesen/geantwortet, lesen, antworten, löschen, neue DN.
  Routen: #/messages, #/messages/sent, #/messages/m/<id>, #/messages/new[/<user>[/<antwort-auf-id>]]
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { listMessages } from "$lib/api/hub";
  import type { Message } from "$lib/api/types";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { currentToken, settings } from "$lib/core/settings.svelte";
  import { refreshInbox } from "$lib/messages/store.svelte";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import { navigate } from "$lib/core/router.svelte";
  import Compose from "./Compose.svelte";
  import MessageDetail from "./MessageDetail.svelte";

  let { params }: { params: string[] } = $props();
  const box = $derived(params[0] === "sent" ? "sent" : "received");
  let reload = $state(0);

  const fmt = (ts: string) =>
    new Date(ts).toLocaleString(settings.lang === "de" ? "de-DE" : "en-GB", { dateStyle: "short", timeStyle: "short" });

  function status(m: Message): { icon: string; label: string } {
    if (box === "sent") return { icon: "send", label: t({ de: "Nachricht gesendet", en: "sent" }) };
    if (m.has_responded) return { icon: "reply", label: t({ de: "geantwortet", en: "responded" }) };
    if (m.read === false) return { icon: "envelope-fill", label: t({ de: "neu", en: "new" }) };
    return { icon: "envelope-open", label: t({ de: "gelesen", en: "read" }) };
  }

  $effect(() => {
    untrack(() => void refreshInbox());
  });
</script>

{#if !currentToken()}
  <PageHeader title={t({ de: "Nachrichten", en: "Messages" })} />
  <p>{t({ de: "Für Nachrichten brauchst du einen API-Token mit dem Scope „messages“.", en: "Messages need an API token with the scope “messages”." })}</p>
  <a href={href("settings")}>{t({ de: "Zu den Einstellungen", en: "Go to settings" })}</a>
{:else if params[0] === "m" && params[1]}
  <MessageDetail id={params[1]} />
{:else if params[0] === "new"}
  <Compose to={params[1] ?? ""} replyTo={params[2] ?? ""} />
{:else}
  <PageHeader title={t({ de: "Nachrichten", en: "Messages" })}>
    {#snippet actions()}
      <Button icon="pencil-square" onclick={() => navigate("messages", "new")}>{t({ de: "Neue DN", en: "New DM" })}</Button>
    {/snippet}
  </PageHeader>

  <nav class="tabs" aria-label={t({ de: "Postfach", en: "Mailbox" })}>
    <a href={href("messages")} aria-current={box === "received" ? "page" : undefined}>{t({ de: "Posteingang", en: "Inbox" })}</a>
    <a href={href("messages", "sent")} aria-current={box === "sent" ? "page" : undefined}>{t({ de: "Postausgang", en: "Outbox" })}</a>
  </nav>

  {#key `${box}-${reload}`}
    <Async load={() => listMessages(box)} keep="messages-{box}">
      {#snippet children(list)}
        {#if !list.length}
          <p class="muted">{t({ de: "Keine Einträge vorhanden.", en: "No entries available." })}</p>
        {:else}
          <ul class="list">
            {#each list as m (m.id)}
              {@const st = status(m)}
              <li>
                <a class="msg" class:unread={box === "received" && m.read === false} href={href("messages", "m", m.id)}>
                  <Icon name={st.icon} label={st.label} />
                  <span class="body">
                    <span class="subject">{m.subject || t({ de: "(ohne Betreff)", en: "(no subject)" })}</span>
                    <span class="meta small muted">
                      {box === "sent" ? t({ de: "an", en: "to" }) + " " + m.recipient.username : t({ de: "von", en: "from" }) + " " + (m.sender?.username ?? "?")}
                      · {fmt(m.timestamp)}
                    </span>
                  </span>
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      {/snippet}
    </Async>
  {/key}
{/if}

<style>
  .tabs {
    display: flex;
    gap: var(--space-2);
    margin-bottom: var(--space-3);
  }
  .tabs a {
    min-height: 2.75rem;
    display: inline-flex;
    align-items: center;
    padding: 0 var(--space-3);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    color: var(--c-text);
    text-decoration: none;
  }
  .tabs a[aria-current="page"] {
    background: var(--c-primary);
    border-color: var(--c-primary);
    color: var(--c-on-primary);
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }
  .msg {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    color: var(--c-text);
    text-decoration: none;
  }
  .msg :global(.bi) {
    font-size: 1.2rem;
    color: var(--c-text-muted);
  }
  .msg.unread {
    border-color: var(--c-primary);
  }
  .msg.unread :global(.bi) {
    color: var(--c-primary);
  }
  .msg.unread .subject {
    font-weight: 700;
    color: var(--c-text-strong);
  }
  .body {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .subject {
    overflow-wrap: anywhere;
  }
</style>
