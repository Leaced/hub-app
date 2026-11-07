<!--
  Empfänger-Feld mit Vorschlägen beim Tippen (ARIA-Combobox: Pfeiltasten, Enter, Escape).
  Vorschläge siehe people.ts; unbekannte Namen werden im Hub nachgeschlagen.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "$lib/core/i18n";
  import { knownPeople, lookupPerson, matchPeople, type Person } from "./people";

  let { value = $bindable("") }: { value?: string } = $props();

  let people: Person[] = [];
  onMount(() => {
    knownPeople().then((p) => {
      people = p;
      if (focused) refresh();
    });
  });

  let suggestions = $state<Person[]>([]);
  let open = $state(false);
  let focused = false;
  let active = $state(-1);
  /** Ergebnis der Prüfung des eingetippten Namens */
  let checked = $state<{ name: string; person: Person | null } | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function refresh() {
    suggestions = matchPeople(people, value);
    active = -1;
    open = suggestions.length > 0;
    clearTimeout(timer);
    const q = value.trim().replace(/^@/, "");
    checked = null;
    if (q.length < 2) return;
    // Nicht in den Vorschlägen → im Hub nachschlagen (verzögert, nicht bei jedem Tastendruck)
    timer = setTimeout(async () => {
      const p = suggestions.find((s) => s.username.toLowerCase() === q.toLowerCase()) ?? (await lookupPerson(q));
      if (value.trim().replace(/^@/, "") !== q) return;
      checked = { name: q, person: p };
      if (p && !suggestions.some((s) => s.username.toLowerCase() === p.username.toLowerCase())) {
        suggestions = [p, ...suggestions];
        open = focused;
      }
    }, 400);
  }

  function choose(p: Person) {
    value = p.username;
    open = false;
    active = -1;
    checked = { name: p.username, person: p };
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      open = true;
      active = (active + 1) % suggestions.length;
    } else if (e.key === "ArrowUp" && suggestions.length) {
      e.preventDefault();
      open = true;
      active = active <= 0 ? suggestions.length - 1 : active - 1;
    } else if (e.key === "Enter" && open && active >= 0) {
      e.preventDefault();
      choose(suggestions[active]);
    } else if (e.key === "Escape" && open) {
      e.stopPropagation();
      open = false;
    }
  }

  const label = (p: Person) => (p.name && p.name !== p.username ? `${p.name} (@${p.username})` : `@${p.username}`);
</script>

<div class="field">
  <label for="recipient">{t({ de: "Empfänger", en: "Recipient" })}</label>
  <input
    id="recipient"
    role="combobox"
    aria-autocomplete="list"
    aria-expanded={open}
    aria-controls="recipient-list"
    aria-activedescendant={open && active >= 0 ? `recipient-opt-${active}` : undefined}
    aria-describedby="recipient-hint"
    bind:value
    required
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    placeholder={t({ de: "Bitte den Namen der empfangenden Person angeben", en: "Please enter the recipient name" })}
    oninput={refresh}
    onfocus={() => {
      focused = true;
      if (value) refresh();
    }}
    onblur={() => {
      focused = false;
      // Klick auf einen Vorschlag zuerst verarbeiten
      setTimeout(() => (open = false), 150);
    }}
    {onkeydown}
  />
  {#if open}
    <ul id="recipient-list" role="listbox" aria-label={t({ de: "Vorschläge", en: "Suggestions" })}>
      {#each suggestions as p, i (p.username)}
        <!-- Tastatur läuft über das Eingabefeld (Combobox-Muster: Pfeiltasten + Enter) -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <li
          id="recipient-opt-{i}"
          role="option"
          aria-selected={i === active}
          class:active={i === active}
          onmousedown={(e) => e.preventDefault()}
          onclick={() => choose(p)}
        >
          <span class="grow">{label(p)}</span>
          {#if p.source === "speaker"}<span class="small muted">{t({ de: "Vortragend", en: "Speaker" })}</span>{/if}
        </li>
      {/each}
    </ul>
  {/if}
  <span id="recipient-hint" class="small" aria-live="polite">
    {#if checked?.person}
      <span class="ok">✓ {label(checked.person)}</span>
    {:else if checked}
      <span class="muted">{t({ de: "Im Hub nicht gefunden (oder Profil nicht öffentlich).", en: "Not found in the Hub (or profile not public)." })}</span>
    {:else}
      <span class="muted">{t({ de: "Benutzername; Vorschläge aus Nachrichten und Vortragenden.", en: "Username; suggestions from messages and speakers." })}</span>
    {/if}
  </span>
</div>

<style>
  .field {
    position: relative;
    display: grid;
    gap: var(--space-1);
  }
  input {
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-3);
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: var(--space-1) 0;
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
    max-height: 18rem;
    overflow-y: auto;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    cursor: pointer;
  }
  li.active,
  li:hover {
    background: var(--c-bg);
    outline: 2px solid var(--c-primary);
    outline-offset: -2px;
  }
  .ok {
    color: var(--c-success);
  }
</style>
