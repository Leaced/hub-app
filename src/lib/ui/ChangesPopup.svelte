<!--
  Popup: Zahl der noch nicht angesehenen Änderungen und Nachrichten, „Ansehen“ und „OK“.
  Wann und worüber: $lib/notify/popup.svelte.ts (Einstellungen → Benachrichtigen).
  Es unterbricht nicht: Wer gerade tippt, scannt oder ein anderes Fenster offen hat, sieht es danach.
-->
<script lang="ts">
  import { t } from "$lib/core/i18n";
  import { navigate, route } from "$lib/core/router.svelte";
  import { closePopup, messagesSeen, popup } from "$lib/notify/popup.svelte";
  import { countKinds, type Kind } from "$lib/schedule/changes";
  import { untrack } from "svelte";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";

  let dialog: HTMLDialogElement | undefined = $state();
  // Auf diesen Seiten sieht man die Neuigkeiten schon bzw. ist man noch nicht angemeldet
  const quiet = $derived((route.module === "schedule" && route.params[0] === "changes") || route.module === "login");
  const shown = $derived(quiet ? null : popup.news);
  $effect(() => {
    if (route.module === "messages" && popup.news?.messages) untrack(messagesSeen);
  });

  const TYPING_MS = 5000;
  let typedAt = 0;
  const busy = () =>
    Date.now() - typedAt < TYPING_MS || [...document.querySelectorAll('dialog[open], [aria-modal="true"]')].some((d) => d !== dialog);
  $effect(() => {
    const el = dialog;
    if (!el) return;
    if (!shown) {
      if (el.open) el.close();
      return;
    }
    if (el.open) return;
    if (!busy()) return el.showModal();
    const timer = setInterval(() => {
      if (busy()) return;
      clearInterval(timer);
      el.showModal();
    }, 1000);
    return () => clearInterval(timer);
  });

  const total = $derived(shown?.changes.length ?? 0);
  const counts = $derived(countKinds(shown?.changes ?? []));
  const KINDS: { kind: Kind; icon: string; label: { de: string; en: string } }[] = [
    { kind: "new", icon: "plus-circle-fill", label: { de: "neu", en: "new" } },
    { kind: "changed", icon: "pencil-fill", label: { de: "geändert", en: "changed" } },
    { kind: "removed", icon: "x-circle-fill", label: { de: "entfallen", en: "cancelled" } },
  ];

  function close() {
    if (shown) closePopup();
  }
  // Nicht als erledigt abhaken: Das macht die Seite, sobald sie die Änderungen zeigt
  const view = () => (total ? navigate("schedule", "changes") : navigate("messages"));
</script>

<svelte:document oninput={() => (typedAt = Date.now())} />

<dialog bind:this={dialog} aria-labelledby="news-title" onclose={close}>
  {#if shown}
    <h2 id="news-title">
      {#if !total}
        {t({ de: "Neue Nachrichten", en: "New messages" })}
      {:else if shown.favoritesOnly}
        {total === 1 ? t({ de: "1 Favorit geändert", en: "1 favourite changed" }) : t({ de: `${total} Favoriten geändert`, en: `${total} favourites changed` })}
      {:else}
        {total === 1 ? t({ de: "1 Änderung am Fahrplan", en: "1 schedule change" }) : t({ de: `${total} Änderungen am Fahrplan`, en: `${total} schedule changes` })}
      {/if}
    </h2>
    {#if total}
      <ul>
        {#each KINDS.filter((k) => counts[k.kind]) as k (k.kind)}
          <li class={k.kind}><Icon name={k.icon} /> {counts[k.kind]} {t(k.label)}</li>
        {/each}
      </ul>
    {/if}
    {#if shown.messages}
      <p>
        <Icon name="envelope" />
        {shown.messages === 1 ? t({ de: "1 ungelesene Nachricht", en: "1 unread message" }) : t({ de: `${shown.messages} ungelesene Nachrichten`, en: `${shown.messages} unread messages` })}
      </p>
    {/if}
    <div class="buttons">
      <Button variant="ghost" onclick={close}>OK</Button>
      <Button onclick={view}>{!total ? t({ de: "Nachrichten ansehen", en: "View messages" }) : t({ de: "Änderungen ansehen", en: "View changes" })}</Button>
    </div>
  {/if}
</dialog>

<style>
  dialog {
    width: min(24rem, calc(100vw - 2rem));
    padding: var(--space-4);
    color: var(--c-text);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow);
  }
  dialog::backdrop {
    background: rgba(0, 0, 0, 0.55);
  }
  h2 {
    margin: 0 0 var(--space-3);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-1);
  }
  p {
    margin: var(--space-2) 0 0;
  }
  .new {
    color: var(--c-added);
  }
  .changed {
    color: var(--c-changed);
  }
  .removed {
    color: var(--c-removed);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-4);
  }
</style>
