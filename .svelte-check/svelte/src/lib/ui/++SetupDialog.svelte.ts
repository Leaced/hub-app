///<reference types="svelte" />
;
import { getEvent } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { currentToken, markSetupSeen, settings } from "$lib/core/settings.svelte";
import Button from "./Button.svelte";
import TokenForm from "./TokenForm.svelte";
function $$render() {

  
  
  
  
  

  const event = $derived(getEvent(settings.eventId));
  const needed = $derived(!settings.setupSeen.includes(event.id));

  let dialog: HTMLDialogElement | undefined = $state();
  let heading: HTMLHeadingElement | undefined = $state();

  $effect(() => {
    if (!dialog) return;
    if (needed && !dialog.open) {
      dialog.showModal();
      heading?.focus();
    } else if (!needed && dialog.open) {
      dialog.close();
    }
  });

  function finish() {
    void markSetupSeen(event.id);
  }
;
async () => {


 { const $$_dialog0 = svelteHTML.createElement("dialog", {     "aria-labelledby":`setup-title`,"oncancel":finish,});dialog = $$_dialog0;
   { svelteHTML.createElement("div", { "class":`stack`,});
     { const $$_h22 = svelteHTML.createElement("h2", {    "id":`setup-title`,"tabindex":-1,});heading = $$_h22;
      t({ de: `Einrichtung: ${event.name}`, en: `Setup: ${event.name}` });
     }
     { const $$_mroFnekoT2C = __sveltets_2_ensureComponent(TokenForm); new $$_mroFnekoT2C({ target: __sveltets_2_any(), props: {  "onsaved":(ok) => ok && finish(),}});}
     { svelteHTML.createElement("div", { "class":`actions`,});
       { const $$_nottuB3C = __sveltets_2_ensureComponent(Button); new $$_nottuB3C({ target: __sveltets_2_any(), props: {   children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"onclick":finish,}});
        currentToken() ? t({ de: "Fertig", en: "Done" }) : t({ de: "Überspringen", en: "Skip" });
       Button}
     }
     { svelteHTML.createElement("p", { "class":`small muted`,});
      t({
        de: "Du kannst den Token jederzeit unter Einstellungen eintragen oder ändern.",
        en: "You can add or change the token in Settings at any time.",
      });
     }
   }
 }


};
return { props: {} as Record<string, never>, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const SetupDialog__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type SetupDialog__SvelteComponent_ = ReturnType<typeof SetupDialog__SvelteComponent_>;
/*Ωignore_endΩ*/export default SetupDialog__SvelteComponent_;