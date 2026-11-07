///<reference types="svelte" />
;
import { t } from "$lib/core/i18n";
import { href } from "$lib/core/router.svelte";
import { favoritesEnabled, scheduleState } from "$lib/schedule/sync.svelte";
import { openExternal, openHubPage } from "$lib/hub/web";
import Button from "$lib/ui/Button.svelte";
import Icon from "$lib/ui/Icon.svelte";
import PageHeader from "$lib/ui/PageHeader.svelte";
import Spinner from "$lib/ui/Spinner.svelte";
import FavoriteButton from "./FavoriteButton.svelte";
import { longDate, time } from "./format";

;type $$ComponentProps =  { guid: string };function $$render() {

  
  
  
  
  
  
  
  
  
  

  let { guid }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const s = $derived(scheduleState.schedule?.sessions.find((x) => x.guid === guid));
  const tz = $derived(scheduleState.schedule?.timeZone ?? "Europe/Berlin");

  function open(url: string) {
    try {
      const h = new URL(url).hostname;
      if (h === "ccc.de" || h.endsWith(".ccc.de")) return openHubPage(url);
    } catch {
      return;
    }
    openExternal(url);
  }
;
async () => {

if(!s){
   { const $$_redaeHegaP0C = __sveltets_2_ensureComponent(PageHeader); new $$_redaeHegaP0C({ target: __sveltets_2_any(), props: {    "title":t({ de: "Fahrplan", en: "Schedule" }),"back":href("schedule"),}});}
  if(scheduleState.loading){
     { const $$_rennipS0C = __sveltets_2_ensureComponent(Spinner); new $$_rennipS0C({ target: __sveltets_2_any(), props: {  "label":t({ de: "Fahrplan wird geladen …", en: "Loading schedule …" }),}});}
  }else{
     { svelteHTML.createElement("p", { "class":`muted`,});t({ de: "Eintrag nicht gefunden.", en: "Entry not found." }); }
  }
}else{
   { const $$_redaeHegaP0C = __sveltets_2_ensureComponent(PageHeader); const $$_redaeHegaP0 = new $$_redaeHegaP0C({ target: __sveltets_2_any(), props: {   "title":s.title,"back":href("schedule"),actions:() => { async ()/*Ωignore_positionΩ*/ => {if(favoritesEnabled()){ { const $$_nottuBetirovaF0C = __sveltets_2_ensureComponent(FavoriteButton); new $$_nottuBetirovaF0C({ target: __sveltets_2_any(), props: {    "guid":s.guid,"title":s.title,}});}}};return __sveltets_2_any(0)},}});/*Ωignore_startΩ*/const {actions} = $$_redaeHegaP0.$$prop_def;/*Ωignore_endΩ*/
    
   PageHeader}
   { svelteHTML.createElement("article", { "class":`stack`,});
    if(s.subtitle){ { svelteHTML.createElement("p", { "class":`subtitle`,});s.subtitle; }}

     { svelteHTML.createElement("dl", { "class":`facts`,});
       { svelteHTML.createElement("dt", {}); { const $$_nocI3C = __sveltets_2_ensureComponent(Icon); new $$_nocI3C({ target: __sveltets_2_any(), props: {    "name":`calendar-event`,"label":t({ de: "Zeit", en: "Time" }),}});} }
       { svelteHTML.createElement("dd", {});longDate(s.startMs, tz); time(s.startMs, tz); time(s.endMs, tz); s.durationMin;  }
       { svelteHTML.createElement("dt", {}); { const $$_nocI3C = __sveltets_2_ensureComponent(Icon); new $$_nocI3C({ target: __sveltets_2_any(), props: {    "name":`geo-alt`,"label":t({ de: "Raum", en: "Room" }),}});} }
       { svelteHTML.createElement("dd", {});s.room; }
      if(s.persons.length){
         { svelteHTML.createElement("dt", {}); { const $$_nocI3C = __sveltets_2_ensureComponent(Icon); new $$_nocI3C({ target: __sveltets_2_any(), props: {    "name":`person`,"label":t({ de: "Personen", en: "Speakers" }),}});} }
         { svelteHTML.createElement("dd", {});s.persons.join(", "); }
      }
      if(s.track){
         { svelteHTML.createElement("dt", {}); { const $$_nocI3C = __sveltets_2_ensureComponent(Icon); new $$_nocI3C({ target: __sveltets_2_any(), props: {    "name":`tag`,"label":`Track`,}});} }
         { svelteHTML.createElement("dd", {});s.track;s.type ? ` · ${s.type}` : ""; }
      }
      if(s.language){
         { svelteHTML.createElement("dt", {}); { const $$_nocI3C = __sveltets_2_ensureComponent(Icon); new $$_nocI3C({ target: __sveltets_2_any(), props: {    "name":`translate`,"label":t({ de: "Sprache", en: "Language" }),}});} }
         { svelteHTML.createElement("dd", {});s.language.toUpperCase(); }
      }
     }

    if(s.abstract){ { svelteHTML.createElement("p", { "class":`text abstract`,});s.abstract; }}
    if(s.description && s.description !== s.abstract){ { svelteHTML.createElement("p", { "class":`text`,});s.description; }}

    if(s.links.length){
       { svelteHTML.createElement("h2", {});t({ de: "Links", en: "Links" }); }
       { svelteHTML.createElement("ul", { "class":`links`,});
          for(let l of __sveltets_2_ensureArray(s.links)){
           { svelteHTML.createElement("li", {}); { svelteHTML.createElement("button", {   "class":`linkbtn`,"onclick":() => open(l.url),}); { const $$_nocI4C = __sveltets_2_ensureComponent(Icon); new $$_nocI4C({ target: __sveltets_2_any(), props: {  "name":`box-arrow-up-right`,}});} l.title || l.url; } }
        }
       }
    }

    if(s.url){
       { svelteHTML.createElement("div", {});
         { const $$_nottuB2C = __sveltets_2_ensureComponent(Button); new $$_nottuB2C({ target: __sveltets_2_any(), props: {     children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"icon":`globe`,"onclick":() => open(s.url),}});t({ de: "Im Hub öffnen", en: "Open in Hub" }); Button}
       }
    }
   }
}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const SessionDetail__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type SessionDetail__SvelteComponent_ = ReturnType<typeof SessionDetail__SvelteComponent_>;
/*Ωignore_endΩ*/export default SessionDetail__SvelteComponent_;