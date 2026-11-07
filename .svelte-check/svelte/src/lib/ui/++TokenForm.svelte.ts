///<reference types="svelte" />
;
import { clearCache, getMe, type Me } from "$lib/api/hub";
import { getEvent } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { currentToken, setToken, settings } from "$lib/core/settings.svelte";
import { hubLinks } from "$lib/hub/links";
import { openHubPage } from "$lib/hub/web";
import { resetFavorites } from "$lib/schedule/sync.svelte";
import Button from "./Button.svelte";

;type $$ComponentProps =  { onsaved?: (ok: boolean) => void };function $$render() {

  
  
  
  
  
  
  
  

  let { onsaved }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const NEEDED_SCOPES = ["read_private", "interact", "read_favorites", "write_favorites"];

  const event = $derived(getEvent(settings.eventId));
  let tokenInput = $state(currentToken());
  let check = $state<{ ok: true; me: Me } | { ok: false; error: string } | null>(null);
  let checking = $state(false);

  async function save() {
    await setToken(event.id, tokenInput);
    clearCache();
    check = null;
    void resetFavorites(event.id);
    if (!currentToken()) return onsaved?.(false);
    checking = true;
    try {
      check = { ok: true, me: await getMe() };
    } catch (e) {
      check = { ok: false, error: e instanceof Error ? e.message : String(e) };
    } finally {
      checking = false;
    }
    onsaved?.(check?.ok === true);
  }

  const missingScopes = $derived.by(() => {
    if (!check || !check.ok) return [];
    const scopes = check.me.token?.scopes;
    return scopes ? NEEDED_SCOPES.filter((s) => !scopes.includes(s)) : [];
  });
;
async () => {


 { svelteHTML.createElement("div", { "class":`stack`,});
   { svelteHTML.createElement("p", {});
    t({
      de: `Mit einem API-Token des ${event.name}-Hubs siehst du deine Badges, löst sie direkt in der App ein und deine Fahrplan-Favoriten werden mit dem Hub abgeglichen.`,
      en: `With an API token from the ${event.name} Hub you see your badges, redeem them right in the app and your schedule favourites are synced with the Hub.`,
    });
   }
   { svelteHTML.createElement("ol", { "class":`steps`,});
     { svelteHTML.createElement("li", {});
      t({ de: "Im Hub anmelden und die Seite „API-Tokens“ öffnen:", en: "Log in to the Hub and open the “API tokens” page:" });
       { svelteHTML.createElement("div", { "class":`step-action`,});
         { const $$_nottuB4C = __sveltets_2_ensureComponent(Button); new $$_nottuB4C({ target: __sveltets_2_any(), props: {     children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"icon":`key`,"onclick":() => openHubPage(hubLinks(event, settings.lang).apiTokens),}});
          t({ de: "API-Tokens öffnen", en: "Open API tokens" });
         Button}
       }
     }
     { svelteHTML.createElement("li", {});
      t({ de: "Neuen Token anlegen und diese Berechtigungen (Scopes) auswählen:", en: "Create a new token with these permissions (scopes):" });
       { svelteHTML.createElement("code", { "class":`scopes`,});NEEDED_SCOPES.join(", "); }
     }
     { svelteHTML.createElement("li", {});t({ de: "Token kopieren, mit „← App“ zurückkommen und hier einfügen.", en: "Copy the token, return with “← App” and paste it here." }); }
   }

   { svelteHTML.createElement("form", {     "class":`row token-form`,"onsubmit":(e) => {
      e.preventDefault();
      save();
    },});
     { svelteHTML.createElement("label", {   "class":`sr-only`,"for":`token-input`,});  }
     { svelteHTML.createElement("input", {            "id":`token-input`,"class":`grow input`,"type":`password`,"bind:value":tokenInput,"autocomplete":`off`,"placeholder":`API-Token`,});/*Ωignore_startΩ*/() => tokenInput = __sveltets_2_any(null);/*Ωignore_endΩ*/}
     { const $$_nottuB2C = __sveltets_2_ensureComponent(Button); new $$_nottuB2C({ target: __sveltets_2_any(), props: {   children:() => { return __sveltets_2_any(0); },"type":`submit`,"disabled":checking,}});t({ de: "Speichern & prüfen", en: "Save & check" }); Button}
   }

   { svelteHTML.createElement("div", { "aria-live":`polite`,});
    if(check?.ok){
       { svelteHTML.createElement("p", { "class":`ok`,});
         t({ de: "Angemeldet als", en: "Signed in as" });
         { svelteHTML.createElement("strong", {});check.me.user.display_name || check.me.user.username || "?"; }
       }
      if(missingScopes.length){
         { svelteHTML.createElement("p", { "class":`warn`,});t({ de: "Fehlende Scopes:", en: "Missing scopes:" }); missingScopes.join(", "); }
      }
    } else if (check && !check.ok){
       { svelteHTML.createElement("p", { "class":`err`,});check.error; }
    }
   }
   { svelteHTML.createElement("p", { "class":`small muted`,});
    t({ de: "Der Token wird unverschlüsselt im App-Datenordner gespeichert.", en: "The token is stored unencrypted in the app data folder." });
   }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const TokenForm__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type TokenForm__SvelteComponent_ = ReturnType<typeof TokenForm__SvelteComponent_>;
/*Ωignore_endΩ*/export default TokenForm__SvelteComponent_;