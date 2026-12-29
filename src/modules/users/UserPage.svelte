<!--
  Person: Profil aus /profiles/ (alle, die im Programm beteiligt sind), das verknüpfte Hub-Konto
  (/users/{username}) und was der Fahrplan weiß, zusammen auf einer Seite. Routen:
    #/users/<guid oder benutzername>
    #/users/profile/<CODE>            Adresse der Profilseite im Hub (/profile/CODE/)
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { getProfile, getProfileByCode, getUser } from "$lib/api/hub";
  import { ApiError } from "$lib/api/client";
  import type { Profile } from "$lib/api/types";
  import { hubUnpublished } from "$lib/hub/site.svelte";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { navigate } from "$lib/core/router.svelte";
  import { currentToken, settings } from "$lib/core/settings.svelte";
  import { PERSON_ROLE } from "$lib/hub/labels";
  import { hubLinks, webLinks } from "$lib/hub/links";
  import { openExternal } from "$lib/hub/web";
  import { findPerson, isUuid, personAt, roleOf } from "$lib/schedule/persons";
  import { scheduleState } from "$lib/schedule/sync.svelte";
  import type { Session } from "$lib/schedule/types";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import DetailHeader from "$lib/ui/DetailHeader.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import LinkList from "$lib/ui/LinkList.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";
  import SessionItem from "../schedule/SessionItem.svelte";

  let { params }: { params: string[] } = $props();
  const byCode = $derived(params[0] === "profile" && !!params[1]);
  const id = $derived((byCode ? params[1] : params[0]) ?? "");
  const event = $derived(getEvent(settings.eventId));
  const links = $derived(hubLinks(event, settings.lang));
  // Der Hub zeigt Profilseiten erst, wenn die Veranstaltung veröffentlicht ist
  const canOpenInHub = $derived(!hubUnpublished(event.id, settings.lang));

  const sessions = $derived(scheduleState.schedule?.sessions ?? []);
  const known = $derived(findPerson(sessions, id));
  const tz = $derived(scheduleState.schedule?.timeZone ?? "Europe/Berlin");
  const now = Date.now();

  async function load(id: string, byCode: boolean) {
    const person = untrack(() => known?.person);
    let failure: unknown;
    const tolerant = (e: unknown) => {
      // 404 = nicht öffentlich oder unbekannt
      if (!(e instanceof ApiError && e.status === 404)) failure = e;
      return null;
    };
    const guid = isUuid(id) ? id : (person?.guid ?? "");
    const profile = await (byCode ? getProfileByCode(id) : guid ? getProfile(guid) : Promise.resolve(null)).catch(tolerant);
    const username = profile?.username || person?.username || (byCode || isUuid(id) ? "" : id);
    const user = username ? await getUser(username).catch(tolerant) : null;
    if (!profile && !user && !person && failure) throw failure;
    return { profile, user, username: user || profile?.username ? username : "" };
  }

  /** Einträge der Person laut Profil und Fahrplan, mit ihrer Rolle dort */
  function appearances(profile: Profile | null): { s: Session; role: ReturnType<typeof roleOf>; title: string }[] {
    const parts = new Map((profile?.participations ?? []).map((p) => [p.event_id, p]));
    const own = new Set(known?.sessions.map((s) => s.guid));
    return sessions
      .filter((s) => parts.has(s.guid) || own.has(s.guid))
      .map((s) => {
        const part = parts.get(s.guid);
        const here = personAt(s, [id, profile?.guid ?? "", profile?.code ?? ""]);
        return { s, role: roleOf({ role: part?.primary_role ?? here?.role ?? "" }), title: part?.title || here?.title || "" };
      });
  }
  const note = (a: { role: ReturnType<typeof roleOf>; title: string }) =>
    [a.role === "SPEAKER" ? "" : t(PERSON_ROLE[a.role].one), a.title].filter(Boolean).join(" · ");
</script>

{#if !id}
  <PageHeader title={t({ de: "Profil", en: "Profile" })} />
  <p class="muted">{t({ de: "Kein Benutzer angegeben.", en: "No user given." })}</p>
{:else}
  {#key params.join("/")}
    <Async load={() => load(id, byCode)}>
      {#snippet children({ profile, user, username })}
        {#if !profile && !user && !known}
          <PageHeader title={isUuid(id) || byCode ? t({ de: "Profil", en: "Profile" }) : `@${id}`} />
          <div class="stack">
            <p>
              {t({
                de: "Dieses Profil ist nicht öffentlich sichtbar oder existiert nicht.",
                en: "This profile is not publicly visible or does not exist.",
              })}
            </p>
            <p class="small muted">
              {t({
                de: "Ist es dein eigenes? Die Sichtbarkeit stellst du im Hub unter „Dein Profil bearbeiten“ ein.",
                en: "Is it your own? You set its visibility in the Hub under “Edit your profile”.",
              })}
            </p>
            <div class="row">
              {#if !isUuid(id) && canOpenInHub}
                <Button variant="ghost" icon="box-arrow-up-right" onclick={() => openExternal(byCode ? links.person(id) : links.user(id))}>{t({ de: "Im Hub öffnen", en: "Open in Hub" })}</Button>
              {/if}
              <Button variant="ghost" icon="pencil" onclick={() => openExternal(links.profile)}>{t({ de: "Dein Profil bearbeiten", en: "Edit your profile" })}</Button>
            </div>
          </div>
        {:else}
          {@const p = known?.person}
          {@const avatar = profile?.avatar?.url || user?.avatar?.url || p?.avatar}
          {@const about = profile?.biography || pickTranslated(user?.description) || p?.bio}
          {@const pronouns = profile?.pronouns || user?.pronouns}
          {@const code = profile?.code || p?.code}
          {@const page = code ? links.person(code) : user || p?.slug ? links.user(user?.slug || p?.slug || username) : ""}
          {@const events = appearances(profile)}
          {@const roles = [...new Set(events.map((e) => e.role))]}
          <DetailHeader title={profile?.display_name || user?.display_name || p?.name || id} url={canOpenInHub ? page : ""} />
          <div class="stack">
            <div class="row head">
              {#if avatar}
                <!-- offline kein kaputtes Bild zeigen -->
                <img class="avatar" src={avatar} alt="" onerror={(e) => ((e.currentTarget as HTMLElement).hidden = true)} />
              {:else}
                <span class="avatar placeholder" aria-hidden="true"><Icon name="person" /></span>
              {/if}
              <div class="stack-tight">
                {#if pronouns}<span><span class="sr-only">{t({ de: "Pronomen:", en: "Pronouns:" })}</span> {pronouns}</span>{/if}
                {#if username}<span class="muted">@{username}</span>{/if}
                {#if user?.status}<span class="small muted">{user.status}</span>{/if}
                {#if roles.length}
                  <ul class="roles" aria-label={t({ de: "Rollen", en: "Roles" })}>
                    {#each roles as r (r)}<li>{t(PERSON_ROLE[r].one)}</li>{/each}
                  </ul>
                {/if}
              </div>
            </div>
            {#if about}<p class="text">{about}</p>{/if}
            <LinkList links={webLinks(profile?.links)} />
            {#if username && currentToken()}
              <div><Button icon="envelope" onclick={() => navigate("messages", "new", username)}>{t({ de: "Nachricht senden", en: "Send message" })}</Button></div>
            {/if}
            {#if events.length}
              <h2 class="headline">{t({ de: "Veranstaltungen", en: "Events" })}</h2>
              <ul class="list">
                {#each events as e (e.s.guid)}<SessionItem s={e.s} {tz} {now} day note={note(e)} />{/each}
              </ul>
            {/if}
          </div>
        {/if}
      {/snippet}
    </Async>
  {/key}
{/if}

<style>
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
  .stack-tight {
    display: grid;
    gap: var(--space-1);
  }
  .roles {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .roles li {
    padding: 0.1rem var(--space-2);
    background: var(--c-tag);
    border: 1px solid var(--c-tag-border);
    border-radius: var(--radius);
    font-size: var(--fs-small);
  }
  .text {
    white-space: pre-wrap;
    margin: 0;
  }
</style>
