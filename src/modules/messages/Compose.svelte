<script lang="ts">
  import { getMessage, sendMessage } from "$lib/api/hub";
  import { ApiError } from "$lib/api/client";
  import { t } from "$lib/core/i18n";
  import { href, navigate } from "$lib/core/router.svelte";
  import Button from "$lib/ui/Button.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";

  let { to = "", replyTo = "" }: { to?: string; replyTo?: string } = $props();
  // svelte-ignore state_referenced_locally
  let recipient = $state(to);
  let subject = $state("");
  let body = $state("");
  let busy = $state(false);
  let error = $state("");

  $effect(() => {
    if (!replyTo) return;
    getMessage(replyTo)
      .then((m) => {
        if (!subject) subject = m.subject.startsWith("Re:") ? m.subject : `Re: ${m.subject}`;
        if (!body) body = "\n\n" + m.body.split("\n").map((l) => "> " + l).join("\n");
      })
      .catch(() => {});
  });

  async function send(e: SubmitEvent) {
    e.preventDefault();
    busy = true;
    error = "";
    try {
      await sendMessage(recipient.trim(), subject.trim(), body);
      navigate("messages", "sent");
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      error =
        status === 404
          ? t({ de: "Empfänger nicht gefunden.", en: "Recipient not found." })
          : status === 429
            ? t({ de: "Zu viele Nachrichten – bitte später erneut.", en: "Too many messages – please try again later." })
            : status === 503 || status === 403
              ? t({ de: "Nachrichten versenden ist momentan deaktiviert.", en: "Sending messages is currently disabled." })
              : err instanceof Error
                ? err.message
                : String(err);
    } finally {
      busy = false;
    }
  }
</script>

<PageHeader title={t({ de: "Neue DN", en: "New DM" })} back={href("messages")} />
<form class="stack" onsubmit={send}>
  <label class="field">
    <span>{t({ de: "Empfänger (Benutzername)", en: "Recipient (username)" })}</span>
    <input bind:value={recipient} required autocomplete="off" autocapitalize="off" spellcheck="false" />
  </label>
  <label class="field">
    <span>{t({ de: "Betreff", en: "Subject" })}</span>
    <input bind:value={subject} required maxlength="200" />
  </label>
  <label class="field">
    <span>{t({ de: "Nachricht", en: "Message" })}</span>
    <textarea bind:value={body} required rows="10"></textarea>
  </label>
  {#if error}<p class="err" role="alert">{error}</p>{/if}
  <div><Button type="submit" icon="send" disabled={busy}>{t({ de: "Senden", en: "Send" })}</Button></div>
</form>

<style>
  .field {
    display: grid;
    gap: var(--space-1);
  }
  input,
  textarea {
    min-height: 44px;
    padding: var(--space-2) var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  textarea {
    resize: vertical;
  }
  .err {
    color: var(--c-danger);
    margin: 0;
  }
</style>
