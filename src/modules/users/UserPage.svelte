<!-- Öffentliches Profil (/users/{username}) – wie die Profilseite im Hub. -->
<script lang="ts">
  import { getUser } from "$lib/api/hub";
  import { ApiError } from "$lib/api/client";
  import { hubUnpublished } from "$lib/hub/site.svelte";
  import { getEvent } from "$lib/config/events";
  import { pickTranslated, t } from "$lib/core/i18n";
  import { navigate } from "$lib/core/router.svelte";
  import { currentToken, settings } from "$lib/core/settings.svelte";
  import { hubLinks } from "$lib/hub/links";
  import { openHubPage } from "$lib/hub/web";
  import Async from "$lib/ui/Async.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Icon from "$lib/ui/Icon.svelte";
  import PageHeader from "$lib/ui/PageHeader.svelte";

  let { params }: { params: string[] } = $props();
  const username = $derived(params[0] ?? "");
  const event = $derived(getEvent(settings.eventId));
  const links = $derived(hubLinks(event, settings.lang));
  // Der Hub zeigt Profilseiten erst, wenn die Veranstaltung veröffentlicht ist
  const canOpenInHub = $derived(!hubUnpublished(event.id, settings.lang));

  /** 404 = Profil nicht öffentlich oder unbekannt → eigener Hinweis statt Fehlermeldung */
  const loadUser = (name: string) => getUser(name).catch((e) => (e instanceof ApiError && e.status === 404 ? null : Promise.reject(e)));
</script>

{#if !username}
  <PageHeader title={t({ de: "Profil", en: "Profile" })} />
  <p class="muted">{t({ de: "Kein Benutzer angegeben.", en: "No user given." })}</p>
{:else}
  {#key username}
    <Async load={() => loadUser(username)}>
      {#snippet children(u)}
        {#if !u}
          <PageHeader title={`@${username}`} />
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
            <div><Button variant="ghost" icon="pencil" onclick={() => openHubPage(links.profile)}>{t({ de: "Dein Profil bearbeiten", en: "Edit your profile" })}</Button></div>
          </div>
        {:else}
        <PageHeader title={u.display_name || u.slug || username} detail />
        <div class="stack">
          <div class="row head">
            {#if u.avatar?.url}
              <img class="avatar" src={u.avatar.url} alt="" />
            {:else}
              <span class="avatar placeholder" aria-hidden="true"><Icon name="person" /></span>
            {/if}
            <div class="stack-tight">
              <span class="muted">@{username}</span>
              {#if u.pronouns}<span class="small">{u.pronouns}</span>{/if}
              {#if u.status}<span class="small muted">{u.status}</span>{/if}
            </div>
          </div>
          {#if u.description}<p class="text">{pickTranslated(u.description)}</p>{/if}
          <div class="row">
            {#if currentToken()}
              <Button icon="envelope" onclick={() => navigate("messages", "new", username)}>{t({ de: "Nachricht senden", en: "Send message" })}</Button>
            {/if}
            {#if canOpenInHub}
              <Button variant="ghost" icon="globe" onclick={() => openHubPage(links.user(u.slug || username))}>
                {t({ de: "Im Hub öffnen", en: "Open in Hub" })}
              </Button>
            {/if}
          </div>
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
    gap: 2px;
  }
  .text {
    white-space: pre-wrap;
    margin: 0;
  }
</style>
