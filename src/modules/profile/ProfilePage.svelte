<!--
  Eigenes Profil, nativ und nur lesend – wie „Mein Dashboard“ im Hub (plainui/profile.html.j2):
  Profilangaben (/auth/me/, Scope "profile"), Badges, Favoriten (Events, Assemblies, Projekte).
  Bearbeiten springt in den Hub (/me/).
-->
<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { getMe, listFavoriteAssemblies, listFavoriteEvents, listFavoriteProjects, listMyBadges } from "$lib/api/hub";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { openExternal } from "$lib/hub/web";
  import { text } from "$lib/schedule/merge";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import BadgeTile from "../badges/BadgeTile.svelte";
  import { dayLabel, time } from "../schedule/format";

  const event = $derived(getEvent(settings.eventId));
  const links = $derived(hubLinks(event, settings.lang));
  const TZ = "Europe/Berlin";
  /** Favoriten sind Beiwerk: Fehler (z. B. fehlender Scope) blenden den Abschnitt nur aus */
  const quiet = <T,>(load: () => Promise<T[]>) => load().catch(() => [] as T[]);
</script>

<PageHeader title={t({ de: "Profil", en: "Profile" })}>
  {#snippet actions()}
    <Button variant="ghost" icon="pencil" onclick={() => openExternal(links.profile)}>{t({ de: "Bearbeiten", en: "Edit" })}</Button>
  {/snippet}
</PageHeader>

<div class="stack">
  <Async load={() => getMe()} keep="me">
    {#snippet children(me)}
      {@const u = me.user}
      {#if !u.username && !u.display_name}
        <p class="warn">
          {t({
            de: "Dein Token hat keinen Zugriff auf das Profil (Berechtigung „profile“). Lege im Hub einen neuen Token mit dieser Berechtigung an.",
            en: "Your token cannot read the profile (scope “profile”). Create a new token with this scope in the Hub.",
          })}
        </p>
      {:else}
        <div class="row head">
          {#if u.avatar?.url}
            <img class="avatar" src={u.avatar.url} alt="" />
          {:else}
            <span class="avatar placeholder" aria-hidden="true"><Icon name="person" /></span>
          {/if}
          <div class="tight">
            <strong class="name">{u.display_name || u.username}</strong>
            {#if u.username}<span class="muted">@{u.username}</span>{/if}
            {#if u.pronouns}<span class="small">{u.pronouns}</span>{/if}
            {#if u.status}<span class="small muted">{u.status}</span>{/if}
          </div>
        </div>
        {#if u.description && pickTranslated(u.description)}<p class="text">{pickTranslated(u.description)}</p>{/if}
        {#if u.dect?.length}
          <p class="small"><Icon name="telephone" label="DECT" /> {u.dect.join(", ")}</p>
        {/if}
        {#if u.username}
          <div><a class="link" href={href("users", u.username)}>{t({ de: "Öffentliche Profilseite ansehen", en: "View public profile" })}</a></div>
        {/if}
      {/if}
    {/snippet}
  </Async>

  <section class="stack" aria-labelledby="p-badges">
    <h2 id="p-badges">Badges</h2>
    <Async load={listMyBadges} keep="my-badges">
      {#snippet children(badges)}
        {#if badges.length}
          <div class="badges">
            {#each badges.slice(0, 12) as b (b.id)}<BadgeTile badge={b} owned />{/each}
          </div>
        {:else}
          <p class="muted">{t({ de: "Noch keine Badges.", en: "No badges yet." })}</p>
        {/if}
        <div class="row">
          <a class="link" href={href("badges")}>{t({ de: "Alle meine Badges", en: "All my badges" })}</a>
          <a class="link" href={href("badges", "manage")}>{t({ de: "Badge-Verwaltung", en: "Manage Badges" })}</a>
        </div>
      {/snippet}
    </Async>
  </section>

  <section class="stack" aria-labelledby="p-fav">
    <h2 id="p-fav">{t({ de: "Meine Favoriten", en: "My Favorites" })}</h2>

    <Async load={() => quiet(listFavoriteEvents)} keep="fav-events">
      {#snippet children(events)}
        {@const list = events.filter((e) => typeof e.schedule_start === "string").sort((a, b) => (a.schedule_start ?? "").localeCompare(b.schedule_start ?? ""))}
        {#if list.length}
          <h3>{t({ de: "Fahrplan", en: "Schedule" })}</h3>
          <ul class="list">
            {#each list as e (e.id)}
              {@const ms = Date.parse(e.schedule_start ?? "")}
              <li>
                <a href={href("schedule", "s", e.id)}>
                  <span class="title">{text(e.name, pickTranslated) || "?"}</span>
                  {#if Number.isFinite(ms)}<span class="small muted mono">{dayLabel(ms, TZ)} {time(ms, TZ)}</span>{/if}
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      {/snippet}
    </Async>

    <Async load={() => quiet(listFavoriteAssemblies)} keep="fav-assemblies">
      {#snippet children(list)}
        {#if list.length}
          <h3>Assemblies</h3>
          <ul class="list">
            {#each list as a (a.id)}<li><a href={href("assemblies", a.id)}><span class="title">{a.name}</span></a></li>{/each}
          </ul>
        {/if}
      {/snippet}
    </Async>

    <Async load={() => quiet(listFavoriteProjects)} keep="fav-projects">
      {#snippet children(list)}
        {#if list.length}
          <h3>{t({ de: "Projekte", en: "Projects" })}</h3>
          <ul class="list">
            {#each list as p (p.id)}<li><a href={href("projects", p.id)}><span class="title">{p.name}</span></a></li>{/each}
          </ul>
        {/if}
      {/snippet}
    </Async>
  </section>
</div>

<style>
  h2,
  h3,
  p {
    margin: 0;
  }
  h3 {
    font-size: 1rem;
    color: var(--c-category);
    text-transform: uppercase;
  }
  .head {
    flex-wrap: nowrap;
    gap: var(--space-3);
  }
  .avatar {
    width: 4.5rem;
    height: 4.5rem;
    border-radius: 50%;
    object-fit: cover;
    flex: none;
  }
  .placeholder {
    display: grid;
    place-items: center;
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    font-size: 2rem;
    color: var(--c-text-muted);
  }
  .tight {
    display: grid;
    gap: 0.125rem;
  }
  .name {
    font-size: 1.25rem;
    color: var(--c-text-strong);
  }
  .text {
    white-space: pre-wrap;
  }
  .warn {
    color: var(--c-warning);
  }
  .link {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
  }
  .badges {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
    gap: var(--space-2);
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }
  .list a {
    display: grid;
    gap: 0.125rem;
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    color: var(--c-text);
    text-decoration: none;
  }
  .title {
    font-weight: 700;
    color: var(--c-text-strong);
  }
  .mono {
    font-family: var(--font-mono);
  }
</style>
