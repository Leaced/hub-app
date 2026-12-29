<!-- Stern für Favoriten. Was er speichert, wissen FavoriteButton (Fahrplan) und HubFavoriteButton (Assemblies, Projekte). -->
<script lang="ts">
  import { t } from "$lib/core/i18n";
  import Icon from "./Icon.svelte";

  let { on, title, failed = false, onclick }: { on: boolean; title: string; failed?: boolean; onclick: (e: MouseEvent) => void } = $props();
</script>

<button
  class="icon-button"
  class:on
  class:failed
  aria-pressed={on}
  aria-label={t({ de: `Favorit: ${title}`, en: `Favourite: ${title}` })}
  title={failed ? t({ de: "Konnte nicht gespeichert werden", en: "Could not be saved" }) : undefined}
  {onclick}
>
  <Icon name={on ? "star-fill" : "star"} />
</button>

<style>
  button {
    color: var(--c-text-muted);
  }
  .on {
    color: var(--c-warning);
  }
  .failed {
    color: var(--c-danger);
  }
</style>
