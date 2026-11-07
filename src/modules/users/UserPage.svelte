<!-- Öffentliches Profil (/users/{username}) – wie die Profilseite im Hub. -->
<script lang="ts">
  import { getUser } from "$lib/api/hub";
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
</script>

{#if !username}
  <PageHeader title={t({ de: "Profil", en: "Profile" })} />
  <p class="muted">{t({ de: "Kein Benutzer angegeben.", en: "No user given." })}</p>
{:else}
  {#key username}
    <Async load={() => getUser(username)}>
      {#snippet children(u)}
        <PageHeader title={u.display_name || u.slug} />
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
            <Button variant="ghost" icon="globe" onclick={() => openHubPage(hubLinks(getEvent(settings.eventId), settings.lang).user(u.slug))}>
              {t({ de: "Im Hub öffnen", en: "Open in Hub" })}
            </Button>
          </div>
        </div>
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
