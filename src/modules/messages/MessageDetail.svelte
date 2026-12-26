<script lang="ts">
  import { deleteMessage, getMessage, markRead } from "$lib/api/hub";
  import type { Message } from "$lib/api/types";
  import { t } from "$lib/core/i18n";
  import { href, navigate } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { refreshInbox } from "$lib/messages/store.svelte";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";

  let { id }: { id: string } = $props();
  let error = $state("");

  async function load(): Promise<Message> {
    const m = await getMessage(id);
    if (m.read === false) {
      await markRead([m.id]).catch(() => {});
      void refreshInbox();
    }
    return m;
  }

  async function remove() {
    if (!confirm(t({ de: "Nachricht löschen?", en: "Delete message?" }))) return;
    try {
      await deleteMessage(id);
      void refreshInbox();
      navigate("messages");
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  const fmt = (ts: string) =>
    new Date(ts).toLocaleString(settings.lang === "de" ? "de-DE" : "en-GB", { dateStyle: "full", timeStyle: "short" });
</script>

<Async {load}>
  {#snippet children(m)}
    <PageHeader title={m.subject || t({ de: "(ohne Betreff)", en: "(no subject)" })} detail back={href("messages")} />
    <article class="stack">
      <dl class="facts">
        <dt>{t({ de: "Von", en: "From" })}</dt>
        <dd>{#if m.sender}<a href={href("users", m.sender.username)}>{m.sender.username}</a>{:else}–{/if}</dd>
        <dt>{t({ de: "An", en: "To" })}</dt>
        <dd><a href={href("users", m.recipient.username)}>{m.recipient.username}</a></dd>
        <dt>{t({ de: "Datum", en: "Date" })}</dt>
        <dd>{fmt(m.timestamp)}</dd>
      </dl>
      <p class="text">{m.body}</p>
      <div class="row">
        {#if m.sender}
          <Button icon="reply" onclick={() => navigate("messages", "new", m.sender!.username, m.id)}>{t({ de: "Antworten", en: "Reply" })}</Button>
        {/if}
        <Button variant="ghost" icon="trash" onclick={remove}>{t({ de: "löschen", en: "Delete" })}</Button>
      </div>
      {#if error}<p class="err" role="alert">{error}</p>{/if}
    </article>
  {/snippet}
</Async>

<style>
  .facts {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space-1) var(--space-3);
    margin: 0;
  }
  dt {
    color: var(--c-text-muted);
  }
  dd {
    margin: 0;
  }
  .text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    margin: 0;
    padding: var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  .err {
    color: var(--c-danger);
  }
</style>
