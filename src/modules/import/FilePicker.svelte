<!--
  Datei mit Favoriten wählen. Bewusst ohne accept: Android kennt .json je nach Herkunft der Datei
  nicht als JSON und würde sie sonst ausgrauen.
-->
<script lang="ts">
  import { t } from "$lib/core/i18n";
  import { navigate, route } from "$lib/core/router.svelte";
  import Button from "$lib/ui/Button.svelte";
  import { readFile } from "./source.svelte";

  let { variant = "primary" }: { variant?: "primary" | "ghost" } = $props();
  let input: HTMLInputElement | undefined = $state();

  async function onchange() {
    const el = input; // die Vorschau ersetzt diesen Knopf, sobald die Datei gelesen ist
    const file = el?.files?.[0];
    if (!el || !file) return;
    await readFile(file);
    el.value = ""; // dieselbe Datei noch einmal wählen können
    if (route.module !== "import") navigate("import");
  }
</script>

<!-- Der Knopf davor öffnet die Auswahl; das Feld selbst ist nicht zu sehen und nicht im Tab-Ablauf -->
<input bind:this={input} type="file" hidden {onchange} />
<Button {variant} icon="folder2-open" onclick={() => input?.click()}>{t({ de: "Datei wählen", en: "Choose file" })}</Button>
