<script lang="ts">
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }: { params: string[] } = $props();
  import { getEvent } from "$lib/config/events";
  import { t } from "$lib/core/i18n";
  import { registry } from "$lib/core/registry";
  import { href } from "$lib/core/router.svelte";
  import { settings } from "$lib/core/settings.svelte";
  import { openHubPage } from "$lib/hub/web";
  import Icon from "$lib/ui/Icon.svelte";

  const event = $derived(getEvent(settings.eventId));
  const tiles = $derived(
    registry.filter((m) => m.id !== "home" && m.nav !== "hidden").sort((a, b) => (a.order ?? 100) - (b.order ?? 100)),
  );
</script>

<section class="hero">
  <p class="eyebrow">{event.name}</p>
  {#if event.motto}<h1>{event.motto}</h1>{/if}
  <p class="muted">{event.start} – {event.end}</p>
</section>

<div class="tiles">
  {#each tiles as m (m.id)}
    {#if m.kind === "web"}
      <button class="tile" onclick={() => openHubPage(m.url(event, settings.lang))}>
        <Icon name={m.icon} /><span>{t(m.title)}</span><Icon name="box-arrow-up-right" />
      </button>
    {:else}
      <a class="tile" href={href(m.id)}><Icon name={m.icon} /><span>{t(m.title)}</span></a>
    {/if}
  {/each}
</div>

<style>
  .hero {
    padding: var(--space-4) 0;
  }
  .eyebrow {
    margin: 0;
    color: var(--c-primary);
    font-family: var(--font-heading);
    font-weight: var(--fw-heading);
    letter-spacing: 0.08em;
  }
  h1 {
    font-size: 2.2rem;
    margin: var(--space-1) 0;
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: var(--space-2);
  }
  .tile {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 64px;
    padding: var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    color: var(--c-text);
    font-weight: 600;
    text-align: left;
    cursor: pointer;
    font-size: 1rem;
  }
  .tile span {
    flex: 1;
  }
  .tile:hover {
    border-color: var(--c-secondary);
    text-decoration: none;
  }
  .tile :global(.bi:first-child) {
    font-size: 1.4rem;
    color: var(--c-secondary);
  }
  .tile :global(.bi-box-arrow-up-right) {
    font-size: 0.8rem;
    opacity: 0.6;
  }
</style>
