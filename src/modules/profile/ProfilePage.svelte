<!--
  Eigenes Profil, nativ und nur lesend – wie „Mein Dashboard“ im Hub (plainui/profile.html.j2):
  Angaben aus /auth/me/ (Scope "profile"), Meine Favoriten, Badges. Favorisierte Veranstaltungen
  sind ein Link auf „Mein Fahrplan“, Assemblies und Projekte klappen auf. Ändern lässt sich das
  Profil nur im Hub (/me/): Die API hat dafür keinen Endpunkt.
-->
<script module lang="ts">
  /** Aufgeklappte Listen bleiben offen, wenn man aus einem Eintrag zurückkommt */
  const open = $state({ assemblies: false, projects: false });
</script>

<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { getMe, listFavoriteAssemblies, listFavoriteProjects, listMyBadges, type FavoriteKind, type Me } from "$lib/api/hub";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href, navigate } from "$lib/core/router.svelte";
  import { cameBack } from "$lib/core/scroll";
  import { settings } from "$lib/core/settings.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { openExternal } from "$lib/hub/web";
  import { favorites } from "$lib/schedule/sync.svelte";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import HubFavoriteButton from "$lib/ui/HubFavoriteButton.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import ListEntry from "$lib/ui/ListEntry.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";

  const event = $derived(getEvent(settings.eventId));
  const links = $derived(hubLinks(event, settings.lang));
  /** Favoriten sind Beiwerk: Fehler (z. B. fehlender Scope) blenden den Abschnitt nur aus */
  const quiet = <T,>(load: () => Promise<T[]>) => load().catch(() => [] as T[]);

  if (!cameBack()) Object.assign(open, { assemblies: false, projects: false });

  const loadAssemblies = () => quiet(listFavoriteAssemblies).then((l) => l.map((a) => ({ id: a.id, name: a.name, place: a.assembly_location })));
  const loadProjects = () => quiet(listFavoriteProjects).then((l) => l.map((p) => ({ id: p.id, name: p.name, place: p.location })));

  // Bearbeitet wird im Browser: beim Zurückkommen gleich den neuen Stand zeigen
  let fresh = $state.raw<Me | null>(null);
  $effect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") getMe().then((m) => (fresh = m), () => {});
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  });

  const count = $derived(favorites.eventId === event.id ? favorites.ids.length : 0);
</script>

<PageHeader
  title={t({ de: "Mein Dashboard", en: "My Dashboard" })}
  menu={[{ id: "edit", icon: "pencil", label: t({ de: "Profil bearbeiten", en: "Edit profile" }), run: () => openExternal(links.profile) }]}
/>

{#snippet favoriteList(kind: Exclude<FavoriteKind, "events">, title: string, load: () => Promise<{ id: string; name: string; place?: string | null }[]>)}
  <Async {load} keep="dashboard-{kind}">
    {#snippet children(list)}
      {#if list.length}
        <details bind:open={open[kind]}>
          <summary class="row-link"><span class="grow">{title}</span> <span class="muted">{list.length}</span> <span class="arrow"><Icon name="chevron-down" /></span></summary>
          <ul class="list">
            {#each list as x (x.id)}
              <ListEntry href={href(kind, x.id)} title={x.name} lines={x.place ? [{ icon: "geo-alt", label: t({ de: "Ort", en: "Location" }), text: x.place }] : []}>
                {#snippet actions()}<HubFavoriteButton {kind} id={x.id} title={x.name} favorited={true} />{/snippet}
              </ListEntry>
            {/each}
          </ul>
        </details>
      {/if}
    {/snippet}
  </Async>
{/snippet}

<div class="stack">
  <Async load={() => getMe()} keep="me">
    {#snippet children(loaded)}
      {@const u = (fresh ?? loaded).user}
      {#if !u.username && !u.display_name}
        <p class="warn">
          {t({
            de: "Dein Token hat keinen Zugriff auf das Profil (Berechtigung „profile“). Lege im Hub einen neuen Token mit dieser Berechtigung an.",
            en: "Your token cannot read the profile (scope “profile”). Create a new token with this scope in the Hub.",
          })}
        </p>
      {:else}
        <div class="head">
          {#if u.avatar?.url}
            <img class="avatar" src={u.avatar.url} alt="" />
          {:else}
            <span class="avatar placeholder" aria-hidden="true"><Icon name="person" /></span>
          {/if}
          <div class="who">
            <strong class="name">{u.display_name || u.username}</strong>
            <span class="muted">{[u.username ? `@${u.username}` : "", u.pronouns].filter(Boolean).join(" · ")}</span>
            {#if u.status}<span class="muted">{u.status}</span>{/if}
            {#if u.dect?.length}<span class="muted"><Icon name="telephone" label="DECT" /> {u.dect.join(", ")}</span>{/if}
          </div>
          <div class="buttons">
            {#if u.username}
              <Button variant="ghost" icon="person" onclick={() => navigate("users", u.username!)}>{t({ de: "Öffentliches Profil ansehen", en: "View public profile" })}</Button>
            {/if}
            <Button variant="ghost" icon="shield" onclick={() => navigate("badges", "manage")}>{t({ de: "Badges verwalten", en: "Manage badges" })}</Button>
          </div>
        </div>
        {#if u.description && pickTranslated(u.description)}<p class="text">{pickTranslated(u.description)}</p>{/if}
      {/if}
    {/snippet}
  </Async>

  <section class="stack" aria-labelledby="p-fav">
    <div><h2 class="headline" id="p-fav">{t({ de: "Meine Favoriten", en: "My Favorites" })}</h2></div>
    <a class="row-link" href={href("schedule", "my")}>
      <span class="grow">{t({ de: "Veranstaltungen", en: "Events" })}</span>
      {#if count}<span class="muted">{count}</span>{/if}
      <Icon name="chevron-right" />
    </a>
    {@render favoriteList("assemblies", "Assemblies", loadAssemblies)}
    {@render favoriteList("projects", t({ de: "Projekte", en: "Projects" }), loadProjects)}
  </section>

  <section class="stack" aria-labelledby="p-badges">
    <div><h2 class="headline" id="p-badges">Badges</h2></div>
    <Async load={() => quiet(listMyBadges)} keep="my-badges">
      {#snippet children(badges)}
        <a class="row-link" href={href("badges")}>
          <span class="grow">{t({ de: "Meine Badges", en: "My Badges" })}</span>
          <span class="muted">{badges.length}</span>
          <Icon name="chevron-right" />
        </a>
      {/snippet}
    </Async>
  </section>
</div>

<style>
  h2,
  p {
    margin: 0;
  }
  section {
    margin-top: var(--space-3);
  }
  /* wie im Hub: Bild links, daneben Name und Knöpfe */
  .head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: var(--space-2) var(--space-3);
  }
  .avatar {
    width: 5.5rem;
    height: 5.5rem;
    border-radius: var(--radius-lg);
    object-fit: cover;
  }
  .placeholder {
    display: grid;
    place-items: center;
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    font-size: 2.6rem;
    color: var(--c-text-muted);
  }
  .who {
    display: grid;
    gap: 0.125rem;
    overflow-wrap: anywhere;
  }
  .name {
    font-size: 1.35rem;
    color: var(--c-text-strong);
  }
  .buttons {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .warn {
    color: var(--c-warning);
  }
  .row-link {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 3rem;
    padding: var(--space-2) var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    color: var(--c-text-strong);
    font-weight: 700;
    text-decoration: none;
    cursor: pointer;
    list-style: none;
  }
  .row-link .grow {
    min-width: 0;
    hyphens: auto;
  }
  .row-link .muted {
    font-weight: 400;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  details[open] > summary {
    margin-bottom: var(--space-2);
  }
  details[open] .arrow {
    transform: rotate(180deg);
  }
</style>
