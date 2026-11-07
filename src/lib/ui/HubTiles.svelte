<!--
  Die sechs Kacheln oben im Seitenmenü, wie im Hub (nav.html.j2 → hub-navbar-buttons):
  Design, Erstellen, Nachrichten, Veranstaltung (im Hub: Dienst wechseln), Sprache, Konto.
  Darunter die Hub-Suche. Menüs klappen als Liste unter den Kacheln auf.
-->
<script lang="ts">
  import { tick } from "svelte";
  import { AUTO_EVENT, getEvent, getEvents } from "$lib/config/events";
  import { t, type Text } from "$lib/core/i18n";
  import { navigate } from "$lib/core/router.svelte";
  import { loggedIn, setToken, settings, updateSettings } from "$lib/core/settings.svelte";
  import { clearCache } from "$lib/api/hub";
  import { resetFavorites } from "$lib/schedule/sync.svelte";
  import { applyNotificationSettings } from "$lib/notify/manager";
  import { hubLinks } from "$lib/hub/links";
  import { openHubPage } from "$lib/hub/web";
  import { THEMES } from "$themes/index";
  import Icon from "./Icon.svelte";
  import { inbox } from "$lib/messages/store.svelte";

  let { onaction }: { onaction?: () => void } = $props();

  interface Option {
    label: string;
    icon?: string;
    selected?: boolean;
    external?: boolean;
    run: () => void;
  }
  interface Tile {
    id: string;
    label: Text;
    icon: string;
    /** Direkte Aktion statt Menü */
    run?: () => void;
    options?: () => Option[];
  }

  const event = $derived(getEvent(settings.eventId));
  const links = $derived(hubLinks(event, settings.lang));

  function web(url: string) {
    onaction?.();
    openHubPage(url);
  }
  /** Abmelden = Token dieser Veranstaltung entfernen (danach nur noch die Anmeldung) */
  async function logout() {
    onaction?.();
    await setToken(getEvent(settings.eventId).id, "");
    clearCache();
    void resetFavorites(getEvent(settings.eventId).id);
    void applyNotificationSettings();
    navigate("login");
  }
  function go(module: string) {
    onaction?.();
    navigate(module);
  }

  const tiles: Tile[] = [
    {
      id: "theme",
      label: { de: "Design", en: "Theme" },
      icon: "palette",
      options: () => [
        { label: t({ de: "Passend zur Veranstaltung", en: "Match event" }), selected: settings.theme === "event", run: () => updateSettings({ theme: "event" }) },
        { label: t({ de: "Hell/Dunkel wie System", en: "Light/dark like system" }), selected: settings.theme === "auto", run: () => updateSettings({ theme: "auto" }) },
        ...THEMES.map((th) => ({ label: th.label, selected: settings.theme === th.id, run: () => updateSettings({ theme: th.id }) })),
      ],
    },
    {
      id: "create",
      label: { de: "Erstellen", en: "Create" },
      icon: "plus-circle",
      options: () => [
        { label: "Assembly", icon: "people-fill", external: true, run: () => web(links.createAssembly) },
        { label: t({ de: "Projekt", en: "Project" }), icon: "hammer", external: true, run: () => web(links.createProject) },
        { label: t({ de: "Self-organized Session", en: "Self-organized session" }), icon: "calendar-plus", external: true, run: () => web(links.createSession) },
      ],
    },
    { id: "messages", label: { de: "Nachrichten", en: "Messages" }, icon: "envelope", run: () => go("messages") },
    {
      id: "event",
      label: { de: "Veranstaltung", en: "Event" },
      icon: "grid-3x3-gap",
      options: () => [
        {
          label: `${t({ de: "Automatisch", en: "Automatic" })} (${getEvent(AUTO_EVENT).name})`,
          selected: settings.eventId === AUTO_EVENT,
          run: () => updateSettings({ eventId: AUTO_EVENT }),
        },
        ...getEvents().map((ev) => ({
          label: ev.motto ? `${ev.name} – ${ev.motto}` : ev.name,
          selected: settings.eventId === ev.id,
          run: () => updateSettings({ eventId: ev.id }),
        })),
        // Backoffice steht schon als „Maschinenraum“ im Menü (gleicher Eintrag im Hub)
        { label: t({ de: "Veranstaltung hinzufügen …", en: "Add event …" }), icon: "plus-circle", run: () => go("events") },
      ],
    },
    {
      id: "lang",
      label: { de: "Sprache", en: "Language" },
      icon: "translate",
      options: () => [
        { label: t({ de: "Wie System", en: "System default" }), selected: settings.language === "auto", run: () => updateSettings({ language: "auto" }) },
        { label: "Deutsch", selected: settings.language === "de", run: () => updateSettings({ language: "de" }) },
        { label: "English", selected: settings.language === "en", run: () => updateSettings({ language: "en" }) },
      ],
    },
    {
      id: "account",
      label: { de: "Konto", en: "Account" },
      icon: "person-circle",
      options: () => [
        // wie das Kontomenü im Hub (components/nav.html.j2)
        { label: t({ de: "Profil", en: "Profile" }), icon: "person", run: () => go("profile") },
        { label: t({ de: "Dein Profil bearbeiten", en: "Edit your profile" }), icon: "pencil", external: true, run: () => web(links.profile) },
        { label: t({ de: "Badge-Verwaltung", en: "Manage Badges" }), icon: "award", external: true, run: () => web(links.manageBadges) },
        { label: t({ de: "Kontoeinstellungen", en: "Account settings" }), icon: "gear", external: true, run: () => web(links.account) },
        { label: t({ de: "Passwort ändern", en: "Change password" }), icon: "shield-lock", external: true, run: () => web(links.changePassword) },
        { label: t({ de: "API Tokens verwalten", en: "Manage API tokens" }), icon: "key", external: true, run: () => web(links.apiTokens) },
        { label: t({ de: "Abmelden", en: "Log out" }), icon: "box-arrow-right", run: logout },
      ],
    },
  ];

  /** Ohne Token: nur Design, Veranstaltung, Sprache */
  const PUBLIC_TILES = ["theme", "event", "lang"];
  const visibleTiles = $derived(loggedIn() ? tiles : tiles.filter((x) => PUBLIC_TILES.includes(x.id)));

  let openId = $state<string | null>(null);
  let panel: HTMLUListElement | undefined = $state();
  const openTile = $derived(tiles.find((x) => x.id === openId));

  async function toggle(tile: Tile) {
    if (tile.run) {
      openId = null;
      tile.run();
      return;
    }
    openId = openId === tile.id ? null : tile.id;
    await tick();
    panel?.querySelector<HTMLElement>("button")?.focus();
  }

  function choose(o: Option) {
    o.run();
    if (o.external) openId = null;
  }

  let query = $state("");
</script>

<div class="tiles">
  {#each visibleTiles as tile (tile.id)}
    <button
      class="tile"
      class:open={openId === tile.id}
      aria-expanded={tile.options ? openId === tile.id : undefined}
      aria-controls={tile.options ? "hub-tile-panel" : undefined}
      onclick={() => toggle(tile)}
    >
      <Icon name={tile.icon} />
      <span class="label">{t(tile.label)}</span>
      {#if tile.id === "messages" && inbox.unread}
        <span class="count" aria-label={t({ de: `${inbox.unread} ungelesen`, en: `${inbox.unread} unread` })}>{inbox.unread}</span>
      {/if}
    </button>
  {/each}
</div>

{#if openTile?.options}
  <ul
    id="hub-tile-panel"
    class="panel"
    bind:this={panel}
    aria-label={t(openTile.label)}
  >
    {#each openTile.options() as o}
      <li>
        <button
          class="option"
          aria-pressed={o.selected === undefined ? undefined : o.selected}
          onclick={() => choose(o)}
          onkeydown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              openId = null;
            }
          }}
        >
          {#if o.selected}<Icon name="check2" />{:else if o.icon}<Icon name={o.icon} />{:else}<span class="spacer"></span>{/if}
          <span class="grow">{o.label}</span>
          {#if o.external}<span class="ext"><Icon name="box-arrow-up-right" /></span>{/if}
        </button>
      </li>
    {/each}
  </ul>
{/if}

{#if loggedIn()}
<form
  class="search"
  role="search"
  onsubmit={(e) => {
    e.preventDefault();
    if (query.trim()) web(links.search(query.trim()));
  }}
>
  <label class="sr-only" for="hub-search">{t({ de: "Im Hub suchen", en: "Search the Hub" })}</label>
  <input id="hub-search" type="search" bind:value={query} placeholder={t({ de: "Suche", en: "Search" })} />
  <button type="submit" aria-label={t({ de: "Suchen", en: "Search" })}><Icon name="search" /></button>
</form>
{/if}

<style>
  /* wie .hub-navbar-buttons / .hub-navbar-tile */
  .tiles {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.5rem;
  }
  .tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    min-height: 2.75rem;
    padding: 0.5rem 0.25rem;
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    color: var(--c-text);
    cursor: pointer;
  }
  .tile {
    position: relative;
  }
  .count {
    position: absolute;
    top: 4px;
    right: 6px;
    min-width: 1.2rem;
    padding: 0 0.3rem;
    border-radius: 999px;
    background: var(--c-danger);
    color: var(--c-bg);
    font-size: 0.7rem;
    font-weight: 700;
    line-height: 1.2rem;
  }
  .tile :global(.bi) {
    font-size: 1.25rem;
  }
  .tile.open {
    border-color: var(--c-primary);
    color: var(--c-primary);
  }
  .label {
    font-size: 0.75rem;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  .panel {
    list-style: none;
    margin: var(--space-2) 0 0;
    padding: var(--space-1);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  .option {
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 44px;
    padding: 0 var(--space-2);
    background: none;
    border: 0;
    color: var(--c-text);
    text-align: left;
    cursor: pointer;
  }
  .option[aria-pressed="true"] {
    color: var(--c-primary);
    font-weight: 700;
  }
  .option:hover {
    background: var(--c-surface-2);
  }
  .spacer {
    width: 1em;
  }
  .ext :global(.bi) {
    font-size: 0.75rem;
    opacity: 0.6;
  }
  .search {
    display: flex;
    margin-top: var(--space-3);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    background: var(--c-surface);
  }
  .search input {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 0 var(--space-3);
    background: transparent;
    border: 0;
  }
  .search button {
    width: 44px;
    background: none;
    border: 0;
    color: var(--c-text);
    cursor: pointer;
  }
</style>
