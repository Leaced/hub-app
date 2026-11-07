///<reference types="svelte" />
;
import { getEvent } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { getModules } from "$lib/core/registry";
import { navigate } from "$lib/core/router.svelte";
import { settings } from "$lib/core/settings.svelte";
import { openHubPage } from "$lib/hub/web";
import Button from "$lib/ui/Button.svelte";

;type $$ComponentProps =  { params: string[] };function $$render() {

  
  
  
  
  
  
  

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { params: _params }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const event = $derived(getEvent(settings.eventId));
  const schedule = $derived(getModules(event.id).find((m) => m.id === "schedule"));

  const fmt = (d: string) =>
    new Date(d + "T12:00:00").toLocaleDateString(settings.lang === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "long" });
;
async () => {


 { svelteHTML.createElement("section", { "class":`hero`,});
   { svelteHTML.createElement("p", { "class":`eyebrow`,});event.name; }
   { svelteHTML.createElement("h1", { "tabindex":-1,});event.motto ?? event.name; }
   { svelteHTML.createElement("p", { "class":`muted`,});fmt(event.start);  fmt(event.end); event.start.slice(0, 4); }
 }

 { svelteHTML.createElement("div", { "class":`actions`,});
   { const $$_nottuB1C = __sveltets_2_ensureComponent(Button); new $$_nottuB1C({ target: __sveltets_2_any(), props: {   children:() => { return __sveltets_2_any(0); },"icon":`qr-code-scan`,"onclick":() => navigate("badges", "scan"),}});t({ de: "Badge scannen", en: "Scan badge" }); Button}
  if(schedule){
     { const $$_nottuB1C = __sveltets_2_ensureComponent(Button); new $$_nottuB1C({ target: __sveltets_2_any(), props: {       children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"icon":`calendar-week`,"onclick":() => (schedule.kind === "web" ? openHubPage(schedule.url(event, settings.lang)) : navigate("schedule")),}});
      t({ de: "Fahrplan", en: "Schedule" });
     Button}
  }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const HomePage__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type HomePage__SvelteComponent_ = ReturnType<typeof HomePage__SvelteComponent_>;
/*Ωignore_endΩ*/export default HomePage__SvelteComponent_;