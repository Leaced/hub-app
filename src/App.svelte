<script lang="ts">
  import { sortModules, type AppModule } from "$lib/core/modules";
  import { platform, systemFontScale, type Platform } from "$lib/core/platform";
  import { getModules } from "$lib/core/registry";
  import { getEvent } from "$lib/config/events";
  import { navigate, route } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { t } from "$lib/core/i18n";
  import Nav from "$lib/ui/Nav.svelte";
  import SetupDialog from "$lib/ui/SetupDialog.svelte";
  import { loadHubMeta } from "$lib/hub/meta.svelte";
  import { refreshMergedSchedule } from "$lib/schedule/sync.svelte";
  import { tick } from "svelte";
  import { applyTheme, resolveTheme } from "$themes/index";

  let currentPlatform = $state<Platform>("web");
  platform().then((p) => (currentPlatform = p));

  const modules = $derived<AppModule[]>(sortModules(getModules(getEvent(settings.eventId).id), currentPlatform));
  const active = $derived(modules.find((m) => m.id === (route.module || "home")));

  $effect(() => {
    applyTheme(resolveTheme(settings.theme, settings.eventId));
    document.documentElement.lang = settings.lang;
    // Alle Größen sind in rem → skaliert die ganze Oberfläche mit.
    // System-Schriftgröße (Android) × eigene Einstellung der App.
    document.documentElement.style.fontSize = `${Math.round(systemFontScale() * (settings.fontScale || 1) * 100)}%`;
  });

  // Barrierefreiheit: Bei Seitenwechsel Fokus auf die Überschrift setzen und ansagen.
  let announcement = $state("");
  let firstRender = true;
  $effect(() => {
    const title = active ? t(active.title) : "";
    void route.params.join("/");
    if (firstRender) {
      firstRender = false;
      return;
    }
    tick().then(() => {
      const h1 = document.querySelector<HTMLElement>("main h1");
      h1?.focus();
      announcement = h1?.textContent?.trim() || title;
    });
  });

  // Stammdaten der Veranstaltung (Logo, Metanav, Räume, Tracks) laden – offline aus dem Cache
  $effect(() => {
    const id = getEvent(settings.eventId).id;
    loadHubMeta(id).then(() => refreshMergedSchedule());
  });

  // System-Hell/Dunkel-Wechsel beachten, wenn "auto" gewählt ist.
  $effect(() => {
    const mq = matchMedia("(prefers-color-scheme: light)");
    const onChange = () => settings.theme === "auto" && applyTheme(resolveTheme("auto", settings.eventId));
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  });

  // Unbekannte Route oder Web-Modul als Route → zur Startseite.
  $effect(() => {
    if (route.module && (!active || active.kind !== "native")) navigate("home");
  });
</script>

<a class="skip-link" href="#main" onclick={(e) => (e.preventDefault(), document.getElementById("main")?.focus())}>
  {t({ de: "Zum Inhalt springen", en: "Skip to content" })}
</a>

<Nav {modules} />

<p class="sr-only" aria-live="polite">{announcement}</p>

<SetupDialog />

<main class="content" id="main" tabindex="-1">
  {#if active && active.kind === "native"}
    {@const Page = active.component}
    {#key active.id}
      <Page params={route.params} />
    {/key}
  {:else}
    <p class="muted">{t({ de: "Seite nicht gefunden.", en: "Page not found." })}</p>
  {/if}
</main>

<style>
  .content {
    max-width: 960px;
    margin: 0 auto;
    padding: calc(var(--nav-height) + var(--space-4) + env(safe-area-inset-top)) var(--space-3)
      calc(var(--space-5) + env(safe-area-inset-bottom));
  }
  @media (min-width: 900px) {
    .content {
      margin-left: 260px;
      padding: var(--space-5);
    }
  }
</style>
