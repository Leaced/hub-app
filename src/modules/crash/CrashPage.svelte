<!--
  Fehlerberichte: Abstürze und Fehler aus Oberfläche, Rust und Android.
  Nichts wird automatisch verschickt – Bericht kopieren oder als GitHub-Issue vorbefüllen.
-->
<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { onMount } from "svelte";
  import { clearCrashes, crashes, deleteCrash, issueUrl, markSeen, reportText, type CrashReport } from "$lib/crash/reports.svelte";
  import { t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { loggedIn, settings } from "$lib/core/settings.svelte";
  import { openExternal } from "$lib/hub/web";
  import Button from "$lib/ui/Button.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";

  onMount(markSeen);

  const SOURCE: Record<CrashReport["source"], { de: string; en: string }> = {
    js: { de: "Oberfläche", en: "Interface" },
    promise: { de: "Oberfläche (async)", en: "Interface (async)" },
    page: { de: "Seite", en: "Page" },
    start: { de: "Start", en: "Startup" },
    rust: { de: "App-Kern (Rust)", en: "App core (Rust)" },
    android: { de: "Android", en: "Android" },
  };

  let copied = $state("");
  async function copy(r: CrashReport) {
    try {
      await navigator.clipboard.writeText(reportText(r));
      copied = r.id;
      setTimeout(() => copied === r.id && (copied = ""), 3000);
    } catch {
      copied = "";
    }
  }
  const when = (ms: number) => new Date(ms).toLocaleString(settings.lang === "de" ? "de-DE" : "en-GB");
</script>

<PageHeader title={t({ de: "Fehlerberichte", en: "Error reports" })} back={href(loggedIn() ? "settings" : "login")} />

<div class="stack">
  <p class="muted">
    {t({
      de: "Hier landen Abstürze und Fehler der App. Sie bleiben auf dem Gerät. Wenn du helfen magst: Bericht kopieren oder als GitHub-Issue melden und kurz beschreiben, was du gerade gemacht hast. API-Tokens werden vorher entfernt.",
      en: "Crashes and errors of the app end up here. They stay on the device. If you'd like to help: copy a report or file it as a GitHub issue and describe what you were doing. API tokens are removed beforehand.",
    })}
  </p>

  {#each crashes.list as r (r.id)}
    <article class="card stack">
      <h2 class="title">{r.message}</h2>
      <p class="small muted">{when(r.at)} · {t(SOURCE[r.source] ?? SOURCE.js)} · {r.event} · {r.route || "–"} · v{r.version} ({r.platform})</p>
      {#if r.stack}
        <details>
          <summary>{t({ de: "Details", en: "Details" })}</summary>
          <pre>{r.stack}</pre>
        </details>
      {/if}
      <div class="row">
        <Button variant="ghost" icon="clipboard" onclick={() => copy(r)}>
          {copied === r.id ? t({ de: "Kopiert", en: "Copied" }) : t({ de: "Kopieren", en: "Copy" })}
        </Button>
        <Button variant="ghost" icon="github" onclick={() => openExternal(issueUrl(r))}>{t({ de: "Als Issue melden", en: "Report issue" })}</Button>
        <Button variant="ghost" icon="trash" onclick={() => deleteCrash(r.id)}>{t({ de: "Löschen", en: "Delete" })}</Button>
      </div>
    </article>
  {:else}
    <p>{t({ de: "Keine Fehler aufgezeichnet.", en: "No errors recorded." })}</p>
  {/each}

  {#if crashes.list.length > 1}
    <div><Button variant="ghost" icon="trash" onclick={clearCrashes}>{t({ de: "Alle löschen", en: "Delete all" })}</Button></div>
  {/if}
</div>

<style>
  .card {
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    padding: var(--space-3);
  }
  h2,
  p {
    margin: 0;
  }
  .title {
    font-size: 1rem;
    font-family: var(--font-mono);
    overflow-wrap: anywhere;
  }
  summary {
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    cursor: pointer;
  }
  pre {
    margin: 0;
    max-height: 20rem;
    overflow: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-family: var(--font-mono);
    font-size: var(--fs-small);
  }
</style>
