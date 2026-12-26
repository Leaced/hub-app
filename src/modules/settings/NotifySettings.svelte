<!--
  Abschnitt "Benachrichtigen": Erlaubnis, Erinnerungen, Meldungsarten, Hintergrundprüfung (Android).
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "$lib/core/i18n";
  import { isMobile } from "$lib/core/platform";
  import { currentToken, settings, updateSettings } from "$lib/core/settings.svelte";
  import { inbox } from "$lib/messages/store.svelte";
  import { nativeAvailable, nativeCall, nativeStatus, type NativeStatus } from "$lib/native/bridge";
  import { applyNotificationSettings } from "$lib/notify/manager";
  import { ensurePermission, notifyNow } from "$lib/notify/notify";
  import Button from "$lib/ui/Button.svelte";

  let permitted = $state<boolean | null>(null);
  let status = $state<NativeStatus | null>(null);
  let mobile = $state(false);
  const native = nativeAvailable();

  async function refreshStatus() {
    permitted = await ensurePermission(false);
    status = await nativeStatus();
  }
  $effect(() => {
    untrack(() => {
      isMobile().then((m) => (mobile = m));
      void refreshStatus();
    });
  });

  async function set(patch: Parameters<typeof updateSettings>[0]) {
    await updateSettings(patch);
    await applyNotificationSettings();
    await refreshStatus();
  }

  async function allow() {
    permitted = await ensurePermission(true);
    if (!permitted && native) await nativeCall("notificationSettings").catch(() => {});
  }

  async function test() {
    await notifyNow("test", t({ de: "Test", en: "Test" }), t({ de: "Benachrichtigungen funktionieren.", en: "Notifications work." }));
  }

  async function runNow() {
    await nativeCall("runNow").catch(() => {});
    setTimeout(refreshStatus, 4000);
  }

  const fmt = (ms: number) => (ms ? new Date(ms).toLocaleString(settings.lang === "de" ? "de-DE" : "en-GB", { dateStyle: "short", timeStyle: "short" }) : "–");
</script>

<section class="stack card" aria-labelledby="notify-title">
  <h2 id="notify-title">{t({ de: "Benachrichtigen", en: "Notifications" })}</h2>

  {#if permitted === false && (settings.notifyPush || settings.reminderMinutes)}
    <div class="hint" role="status">
      <p>{t({ de: "Benachrichtigungen sind für die App nicht erlaubt.", en: "Notifications are not allowed for the app." })}</p>
      <Button icon="bell" onclick={allow}>{t({ de: "Erlauben", en: "Allow" })}</Button>
    </div>
  {/if}

  <label class="field">
    <span>{t({ de: "Erinnerung vor Favoriten", en: "Reminder before favourites" })}</span>
    <select value={String(settings.reminderMinutes)} onchange={(e) => set({ reminderMinutes: Number(e.currentTarget.value) })}>
      <option value="0">{t({ de: "Aus", en: "Off" })}</option>
      {#each [5, 10, 15, 30] as m}<option value={String(m)}>{m} {t({ de: "Minuten vorher", en: "minutes before" })}</option>{/each}
    </select>
  </label>
  {#if status && !status.exactAlarms && settings.reminderMinutes}
    <div class="hint">
      <p class="small">
        {t({
          de: "Android kann Erinnerungen um einige Minuten verschieben. Für pünktliche Erinnerungen „Wecker & Erinnerungen“ erlauben.",
          en: "Android may delay reminders by a few minutes. Allow “Alarms & reminders” for punctual reminders.",
        })}
      </p>
      <Button variant="ghost" icon="alarm" onclick={() => nativeCall("exactAlarmSettings")}>
        {t({ de: "Pünktliche Erinnerungen erlauben", en: "Allow punctual reminders" })}
      </Button>
    </div>
  {/if}

  <fieldset>
    <legend>{t({ de: "Informieren, wenn …", en: "Tell me when …" })}</legend>
    <label class="check">
      <input type="checkbox" checked={settings.notifyFavoriteChanges} onchange={(e) => set({ notifyFavoriteChanges: e.currentTarget.checked })} />
      <span>
        {t({ de: "sich ein Favorit ändert (Zeit, Ort, Titel, entfällt) – auch Self-organized Sessions", en: "a favourite changes (time, location, title, cancelled) – including self-organized sessions" })}
      </span>
    </label>
    <label class="check">
      <input type="checkbox" checked={settings.notifyScheduleChanges} onchange={(e) => set({ notifyScheduleChanges: e.currentTarget.checked })} />
      <span>{t({ de: "sich der Fahrplan ändert (neu, geändert, entfällt)", en: "the schedule changes (new, changed, cancelled)" })}</span>
    </label>
    <label class="check">
      <input type="checkbox" checked={settings.notifyMessages} onchange={(e) => set({ notifyMessages: e.currentTarget.checked })} />
      <span>{t({ de: "eine neue persönliche Nachricht eingeht", en: "a new personal message arrives" })}</span>
    </label>
    {#if settings.notifyMessages && (!currentToken() || !inbox.available)}
      <p class="small muted">
        {t({ de: "Braucht einen API-Token mit dem Scope „messages“.", en: "Needs an API token with the scope “messages”." })}
      </p>
    {/if}
  </fieldset>

  <fieldset>
    <legend>{t({ de: "… und zwar", en: "… by" })}</legend>
    <label class="check">
      <input type="checkbox" checked={settings.notifyPush} onchange={(e) => set({ notifyPush: e.currentTarget.checked })} />
      <span>{t({ de: "als Push-Benachrichtigung", en: "push notification" })}</span>
    </label>
    <label class="check">
      <input type="checkbox" checked={settings.notifyPopup} onchange={(e) => set({ notifyPopup: e.currentTarget.checked })} />
      <span>{t({ de: "als Popup in der App", en: "a popup in the app" })}</span>
    </label>
  </fieldset>

  {#if native && settings.notifyPush}
    <label class="field">
      <span>{t({ de: "Hintergrundprüfung bei geschlossener App", en: "Background check while the app is closed" })}</span>
      <select value={String(settings.backgroundMinutes)} onchange={(e) => set({ backgroundMinutes: Number(e.currentTarget.value) })}>
        <option value="0">{t({ de: "Aus", en: "Off" })}</option>
        {#each [15, 30, 60, 120] as m}<option value={String(m)}>{t({ de: `etwa alle ${m} Minuten`, en: `about every ${m} minutes` })}</option>{/each}
      </select>
    </label>
    <p class="small muted">
      {t({
        de: "Prüft Fahrplan, Änderungen an Favoriten (inkl. Self-organized Sessions) und neue Nachrichten – nur mit Internet. Android legt den genauen Zeitpunkt selbst fest (Akku sparen). Ändert sich die Zeit eines Favoriten, passt die App die Erinnerung beim nächsten Öffnen an.",
        en: "Checks the schedule, changes to favourites (incl. self-organized sessions) and new messages – only with internet. Android picks the exact time itself (battery saving). If a favourite's time changes, the reminder is updated the next time you open the app.",
      })}
    </p>
    {#if status}
      <p class="small">{t({ de: "Letzte Prüfung", en: "Last check" })}: {fmt(status.lastRun)}</p>
    {/if}
  {:else if !native}
    <p class="small muted">
      {mobile
        ? ""
        : t({ de: "Auf diesem System wird nur geprüft, solange die App offen ist.", en: "On this system checks only run while the app is open." })}
    </p>
  {/if}

  <div class="row">
    <Button variant="ghost" icon="bell" onclick={test}>{t({ de: "Testbenachrichtigung", en: "Test notification" })}</Button>
    {#if native && settings.notifyPush}
      <Button variant="ghost" icon="arrow-repeat" onclick={runNow}>{t({ de: "Jetzt prüfen", en: "Check now" })}</Button>
    {/if}
  </div>
</section>

<style>
  .card {
    background: var(--c-surface);
    border: 1px solid var(--c-border);
    border-radius: var(--radius-lg);
    padding: var(--space-3);
  }
  h2 {
    margin: 0;
  }
  p {
    margin: 0;
  }
  .hint {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    gap: var(--space-2);
    padding: var(--space-3);
    border: 1px solid var(--c-warning);
    border-radius: var(--radius);
  }
  .field {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-1);
  }
  select {
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    background: var(--c-bg);
    border: 1px solid var(--c-border);
    border-radius: var(--radius);
  }
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-1);
  }
  legend {
    padding: 0;
    margin-bottom: var(--space-1);
  }
  .check {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    min-height: 2.75rem;
  }
  .check span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .check input {
    width: 1.4rem;
    height: 1.4rem;
    margin-top: 0.1rem;
    flex: none;
    accent-color: var(--c-primary);
  }
</style>
