<!-- Rückfrage vor fremden Seiten (siehe $lib/hub/leaving.svelte.ts), wie dereferrer.html.j2 im Hub -->
<script lang="ts">
  import { t } from "$lib/core/i18n";
  import { allowSite, leaving, siteOf } from "$lib/hub/leaving.svelte";
  import { openNow } from "$lib/hub/web";
  import Button from "./Button.svelte";

  let dialog: HTMLDialogElement | undefined = $state();
  $effect(() => {
    if (leaving.url && !dialog?.open) dialog?.showModal();
    else if (!leaving.url && dialog?.open) dialog.close();
  });

  const site = $derived(siteOf(leaving.url));
  const domain = $derived(site.replace(/^https:\/\//, ""));
  /** Die Domain hervorheben: Darauf kommt es an, der Rest der Adresse kann sonst etwas vortäuschen */
  const rest = $derived(site && site !== "null" ? new URL(leaving.url).href.slice(site.length) : leaving.url);

  function follow(always: boolean) {
    const url = leaving.url;
    leaving.url = "";
    if (always) void allowSite(url);
    void openNow(url);
  }
</script>

<dialog bind:this={dialog} aria-labelledby="leave-title" aria-describedby="leave-about leave-url" onclose={() => (leaving.url = "")} onclick={(e) => e.target === dialog && (leaving.url = "")}>
  <div class="box stack">
    <h2 id="leave-title">{t({ de: "Externer Link", en: "External link" })}</h2>
    <p id="leave-about">
      {t({
        de: "Du verlässt den Hub. Für externe Seiten sind allein deren Betreiber verantwortlich, auch für Datenschutz und Jugendschutz.",
        en: "You are leaving the Hub. External sites are solely the responsibility of their owners, including data and youth protection.",
      })}
    </p>
    <p class="url" id="leave-url">{#if site && site !== "null"}<strong>{site}</strong>{/if}{rest}</p>
    <div class="actions">
      <Button icon="box-arrow-up-right" onclick={() => follow(false)}>{t({ de: "Link folgen", en: "Follow link" })}</Button>
      {#if /^https?:/.test(site)}
        <Button variant="ghost" onclick={() => follow(true)}>{t({ de: `Folgen und ${domain} immer erlauben`, en: `Follow and always allow ${domain}` })}</Button>
      {/if}
      <Button variant="ghost" onclick={() => (leaving.url = "")}>{t({ de: "Zurück", en: "Back" })}</Button>
    </div>
  </div>
</dialog>

<style>
  dialog {
    width: calc(100% - 2 * var(--space-3));
    max-width: 30rem;
    max-height: 85dvh;
    padding: 0;
    overflow-y: auto;
    color: var(--c-text);
    background: var(--c-bg);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
  }
  dialog::backdrop {
    background: rgba(0, 0, 0, 0.55);
  }
  .box {
    padding: var(--space-3);
  }
  h2,
  p {
    margin: 0;
  }
  .url {
    max-height: 9rem;
    overflow-y: auto;
    padding: var(--space-2);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    overflow-wrap: anywhere;
  }
  .actions {
    display: grid;
    gap: var(--space-2);
    overflow-wrap: anywhere;
  }
</style>
