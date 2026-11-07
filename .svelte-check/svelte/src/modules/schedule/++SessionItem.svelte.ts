///<reference types="svelte" />
;
import type { Session } from "$lib/schedule/types";
import { t } from "$lib/core/i18n";
import { href } from "$lib/core/router.svelte";
import FavoriteButton from "./FavoriteButton.svelte";
import { favoritesEnabled } from "$lib/schedule/sync.svelte";
import { time } from "./format";

;type $$ComponentProps =  { s: Session; tz: string; now: number };function $$render() {

  
  
  
  
  
  

  let { s, tz, now }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
  const running = $derived(now >= s.startMs && now < s.endMs);
  const past = $derived(now >= s.endMs);
;
async () => {

 { svelteHTML.createElement("li", {   "class":`item`,});past;running;
   { svelteHTML.createElement("a", {   "class":`body`,"href":href("schedule", "s", s.guid),});
     { svelteHTML.createElement("span", { "class":`title`,});s.title; }
    if(s.subtitle){ { svelteHTML.createElement("span", { "class":`subtitle small`,});s.subtitle; }}
     { svelteHTML.createElement("span", { "class":`meta small muted`,});
      time(s.startMs, tz); time(s.endMs, tz);  s.room;s.language ? ` · ${s.language.toUpperCase()}` : "";
      if(running){ { svelteHTML.createElement("strong", { "class":`live`,}); t({ de: "läuft", en: "now" }); }}
     }
    if(s.persons.length){ { svelteHTML.createElement("span", { "class":`persons small`,});s.persons.join(", "); }}
    if(s.track){ { svelteHTML.createElement("span", { "class":`track small muted`,});s.track; }}
   }
  if(favoritesEnabled()){ { const $$_nottuBetirovaF1C = __sveltets_2_ensureComponent(FavoriteButton); new $$_nottuBetirovaF1C({ target: __sveltets_2_any(), props: {    "guid":s.guid,"title":s.title,}});}}
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const SessionItem__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type SessionItem__SvelteComponent_ = ReturnType<typeof SessionItem__SvelteComponent_>;
/*Ωignore_endΩ*/export default SessionItem__SvelteComponent_;