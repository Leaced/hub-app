<!--
  Abschnitt "Benachrichtigen": Erlaubnis, Erinnerungen, Meldungsarten, Hintergrundprüfung (Android).
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "$lib/core/i18n";
  import { settings, updateSettings } from "$lib/core/settings.svelte";
  import { nativeAvailable, nativeCall, nativeStatus, type NativeStatus } from "$lib/native/bridge";
  import { applyNotificationSettings } from "$lib/notify/manager";
  import { ensurePermission } from "$lib/notify/notify";
  import Button from "$lib/ui/Button.svelte";

  let permitted = $state<boolean | null>(null);
  let status = $state<NativeStatus | null>(null);
  const native = nativeAvailable();

  async function refreshStatus() {
    permitted = await ensurePermission(false);
    status = await nativeStatus();
  }
  $effect(() => {
    untrack(() => void refreshStatus());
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
</script>

<!-- Rückkehr aus den Android-Einstellungen -->
<svelte:document onvisibilitychange={() => document.visibilityState === "visible" && void refreshStatus()} />

<section class="card settings-group" aria-labelledby="notify-title">
  <h2 id="notify-title">{t({ de: "Benachrichtigungen", en: "Notifications" })}</h2>

  {#if permitted === false && (settings.notifyPush || settings.reminderMinutes)}
    <div role="status"><Button icon="bell" onclick={allow}>{t({ de: "Benachrichtigungen erlauben", en: "Allow notifications" })}</Button></div>
  {/if}

  <label class="settings-row">
    <span>{t({ de: "Erinnerung an Favoriten", en: "Reminder for favourites" })}</span>
    <select class="input" value={String(settings.reminderMinutes)} onchange={(e) => set({ reminderMinutes: Number(e.currentTarget.value) })}>
      <option value="0">{t({ de: "Aus", en: "Off" })}</option>
      {#each [5, 10, 15, 30] as m (m)}<option value={String(m)}>{m} {t({ de: "Minuten", en: "minutes" })}</option>{/each}
    </select>
  </label>
  {#if status && !status.exactAlarms && settings.reminderMinutes}
    <div>
      <Button variant="ghost" icon="alarm" onclick={() => nativeCall("exactAlarmSettings").catch(() => {})}>
        {t({ de: "Pünktliche Erinnerungen erlauben", en: "Allow punctual reminders" })}
      </Button>
    </div>
  {/if}

  <fieldset>
    <legend>{t({ de: "Informieren über", en: "Tell me about" })}</legend>
    <label class="settings-row">
      <span>{t({ de: "Änderungen an Favoriten", en: "Changes to favourites" })}</span>
      <input type="checkbox" checked={settings.notifyFavoriteChanges} onchange={(e) => set({ notifyFavoriteChanges: e.currentTarget.checked })} />
    </label>
    <label class="settings-row">
      <span>{t({ de: "Änderungen am Fahrplan", en: "Changes to the schedule" })}</span>
      <input type="checkbox" checked={settings.notifyScheduleChanges} onchange={(e) => set({ notifyScheduleChanges: e.currentTarget.checked })} />
    </label>
    <label class="settings-row">
      <span>{t({ de: "Neue Nachrichten", en: "New messages" })}</span>
      <input type="checkbox" checked={settings.notifyMessages} onchange={(e) => set({ notifyMessages: e.currentTarget.checked })} />
    </label>
  </fieldset>

  <fieldset>
    <legend>{t({ de: "Anzeigen als", en: "Show as" })}</legend>
    <label class="settings-row">
      <span>{t({ de: "Push-Benachrichtigung", en: "Push notification" })}</span>
      <input type="checkbox" checked={settings.notifyPush} onchange={(e) => set({ notifyPush: e.currentTarget.checked })} />
    </label>
    <label class="settings-row">
      <span>{t({ de: "Popup in der App", en: "Popup in the app" })}</span>
      <input type="checkbox" checked={settings.notifyPopup} onchange={(e) => set({ notifyPopup: e.currentTarget.checked })} />
    </label>
  </fieldset>

  {#if native && settings.notifyPush}
    <label class="settings-row">
      <span>{t({ de: "Im Hintergrund prüfen", en: "Check in the background" })}</span>
      <select class="input" value={String(settings.backgroundMinutes)} onchange={(e) => set({ backgroundMinutes: Number(e.currentTarget.value) })}>
        <option value="0">{t({ de: "Aus", en: "Off" })}</option>
        {#each [15, 30, 60, 120] as m (m)}<option value={String(m)}>{t({ de: `Alle ${m} Minuten`, en: `Every ${m} minutes` })}</option>{/each}
      </select>
    </label>
  {/if}
</section>
