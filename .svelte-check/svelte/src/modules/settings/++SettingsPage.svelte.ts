///<reference types="svelte" />
;
import { AUTO_EVENT, getEvent, getEvents } from "$lib/config/events";
import { refreshRemoteConfig, remote } from "$lib/config/remote.svelte";
import { t } from "$lib/core/i18n";
import { settings, updateSettings } from "$lib/core/settings.svelte";
import TokenForm from "$lib/ui/TokenForm.svelte";
import Button from "$lib/ui/Button.svelte";
import PageHeader from "$lib/ui/PageHeader.svelte";
import { THEMES } from "$themes/index";
import { systemFontScale } from "$lib/core/platform";
import { applyNotificationSettings } from "$lib/notify/manager";

;type $$ComponentProps =  { params: string[] };function $$render() {

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
  
  
  
  
  
  
  
  
  
  

  async function setNotify(patch: Partial<typeof settings>) {
    await updateSettings(patch);
    await applyNotificationSettings();
  }

  const FONT_SCALES = [0.875, 1, 1.125, 1.25, 1.5, 1.75, 2];

  let refreshing = $state(false);
  let refreshMsg = $state("");
  async function refresh() {
    refreshing = true;
    const ok = await refreshRemoteConfig();
    refreshMsg = ok
      ? t({ de: "Konfiguration aktualisiert.", en: "Configuration updated." })
      : t({ de: "Konnte nicht geladen werden – eingebaute bzw. gespeicherte Werte bleiben aktiv.", en: "Could not load – built-in or cached values stay active." });
    refreshing = false;
  }

;
async () => {

 { const $$_redaeHegaP0C = __sveltets_2_ensureComponent(PageHeader); new $$_redaeHegaP0C({ target: __sveltets_2_any(), props: {  "title":t({ de: "Einstellungen", en: "Settings" }),}});}

 { svelteHTML.createElement("div", { "class":`stack`,});
   { svelteHTML.createElement("label", { "class":`field`,});
     { svelteHTML.createElement("span", {});t({ de: "Veranstaltung", en: "Event" }); }
     { svelteHTML.createElement("select", {   "value":settings.eventId,"onchange":(e) => updateSettings({ eventId: e.currentTarget.value }),});
       { svelteHTML.createElement("option", { "value":AUTO_EVENT,});t({ de: "Automatisch", en: "Automatic" }); getEvent(AUTO_EVENT).name;  }
         for(let ev of __sveltets_2_ensureArray(getEvents())){ev.id; { svelteHTML.createElement("option", { "value":ev.id,});ev.name;ev.motto ? ` – ${ev.motto}` : ""; }}
     }
   }

   { svelteHTML.createElement("label", { "class":`field`,});
     { svelteHTML.createElement("span", {});t({ de: "Design", en: "Theme" }); }
     { svelteHTML.createElement("select", {   "value":settings.theme,"onchange":(e) => updateSettings({ theme: e.currentTarget.value }),});
       { svelteHTML.createElement("option", { "value":`event`,});t({ de: "Passend zur Veranstaltung", en: "Match event" }); }
       { svelteHTML.createElement("option", { "value":`auto`,});t({ de: "Hell/Dunkel wie System", en: "Light/dark like system" }); }
        for(let th of __sveltets_2_ensureArray(THEMES)){ { svelteHTML.createElement("option", { "value":th.id,});th.label; }}
     }
   }

   { svelteHTML.createElement("label", { "class":`field`,});
     { svelteHTML.createElement("span", {});t({ de: "Schriftgröße (zusätzlich zum System)", en: "Text size (on top of system)" }); }
     { svelteHTML.createElement("select", {   "value":String(settings.fontScale),"onchange":(e) => updateSettings({ fontScale: Number(e.currentTarget.value) }),});
        for(let f of __sveltets_2_ensureArray(FONT_SCALES)){ { svelteHTML.createElement("option", { "value":String(f),});Math.round(f * 100);  }}
     }
     { svelteHTML.createElement("span", { "class":`small muted`,});
      t({
        de: `Die Schriftgröße aus den Systemeinstellungen (${Math.round(systemFontScale() * 100)} %) wird übernommen; Hub-Webseiten folgen nur dieser.`,
        en: `The system text size (${Math.round(systemFontScale() * 100)} %) is applied; Hub web pages follow only that.`,
      });
     }
   }

   { svelteHTML.createElement("label", { "class":`field`,});
     { svelteHTML.createElement("span", {});t({ de: "Sprache", en: "Language" }); }
     { svelteHTML.createElement("select", {   "value":settings.language,"onchange":(e) => updateSettings({ language: e.currentTarget.value as "auto" | "de" | "en" }),});
       { svelteHTML.createElement("option", { "value":`auto`,});t({ de: "Wie System", en: "System default" }); }
       { svelteHTML.createElement("option", { "value":`de`,});  }
       { svelteHTML.createElement("option", { "value":`en`,});  }
     }
   }

   { svelteHTML.createElement("section", { "class":`stack card`,});
     { svelteHTML.createElement("h2", {});t({ de: "Benachrichtigungen", en: "Notifications" }); }
     { svelteHTML.createElement("label", { "class":`field`,});
       { svelteHTML.createElement("span", {});t({ de: "Erinnerung vor Favoriten", en: "Reminder before favourites" }); }
       { svelteHTML.createElement("select", {   "value":String(settings.reminderMinutes),"onchange":(e) => setNotify({ reminderMinutes: Number(e.currentTarget.value) }),});
         { svelteHTML.createElement("option", { "value":`0`,});t({ de: "Aus", en: "Off" }); }
          for(let m of __sveltets_2_ensureArray(([5, 10, 15, 30]))){ { svelteHTML.createElement("option", { "value":String(m),});m; t({ de: "Minuten vorher", en: "minutes before" }); }}
       }
     }
     { svelteHTML.createElement("label", { "class":`check`,});
       { svelteHTML.createElement("input", {      "type":`checkbox`,"checked":settings.notifyFavoriteChanges,"onchange":(e) => setNotify({ notifyFavoriteChanges: e.currentTarget.checked }),});}
       { svelteHTML.createElement("span", {});t({ de: "Wenn sich ein Favorit ändert (Zeit, Raum, Titel, entfällt)", en: "When a favourite changes (time, room, title, cancelled)" }); }
     }
     { svelteHTML.createElement("label", { "class":`check`,});
       { svelteHTML.createElement("input", {      "type":`checkbox`,"checked":settings.notifyScheduleChanges,"onchange":(e) => setNotify({ notifyScheduleChanges: e.currentTarget.checked }),});}
       { svelteHTML.createElement("span", {});t({ de: "Wenn eine neue Fahrplan-Version erscheint", en: "When a new schedule version is published" }); }
     }
     { svelteHTML.createElement("p", { "class":`small muted`,});
      t({
        de: "Android prüft auch bei geschlossener App etwa alle 30 Minuten (mit Internet). Unter Linux nur, solange die App offen ist.",
        en: "Android also checks about every 30 minutes while the app is closed (with internet). On Linux only while the app is open.",
      });
     }
   }

   { svelteHTML.createElement("section", { "class":`stack card`,});
     { svelteHTML.createElement("h2", {});t({ de: "Hub-API-Token", en: "Hub API token" }); getEvent(settings.eventId).name;  }
     { const $$_mroFnekoT2C = __sveltets_2_ensureComponent(TokenForm); new $$_mroFnekoT2C({ target: __sveltets_2_any(), props: {}});}
   }

   { svelteHTML.createElement("section", { "class":`stack card`,});
     { svelteHTML.createElement("h2", {});t({ de: "Konfiguration", en: "Configuration" }); }
     { svelteHTML.createElement("p", { "class":`small muted`,});
      t({ de: "Veranstaltungen und Menüeinträge werden nachgeladen. Stand:", en: "Events and menu entries are loaded remotely. Status:" });
      remote.source === "builtin"
        ? t({ de: "eingebaut", en: "built-in" })
        : `${remote.source === "network" ? t({ de: "aktuell", en: "current" }) : t({ de: "zwischengespeichert", en: "cached" })}, ${new Date(remote.updatedAt ?? "").toLocaleString(settings.lang)}`;
     }
     { svelteHTML.createElement("div", {});
       { const $$_nottuB3C = __sveltets_2_ensureComponent(Button); new $$_nottuB3C({ target: __sveltets_2_any(), props: {       children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"icon":`arrow-clockwise`,"disabled":refreshing,"onclick":refresh,}});
        t({ de: "Jetzt aktualisieren", en: "Refresh now" });
       Button}
     }
    if(refreshMsg){ { svelteHTML.createElement("p", { "class":`small`,});refreshMsg; }}
   }

   { svelteHTML.createElement("p", { "class":`small muted`,});
    t({
      de: "Inoffizielle App, nicht vom CCC. Daten: Hub-API. Quellcode: MIT.",
      en: "Unofficial app, not by the CCC. Data: Hub API. Source code: MIT.",
    });
   }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const SettingsPage__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type SettingsPage__SvelteComponent_ = ReturnType<typeof SettingsPage__SvelteComponent_>;
/*Ωignore_endΩ*/export default SettingsPage__SvelteComponent_;