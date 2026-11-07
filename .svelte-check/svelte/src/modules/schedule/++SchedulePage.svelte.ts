///<reference types="svelte" />
;
import { onDestroy } from "svelte";
import { getEvent } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { settings } from "$lib/core/settings.svelte";
import { favorites, favoritesEnabled, loadFavorites, loadSchedule, scheduleState } from "$lib/schedule/sync.svelte";
import { href } from "$lib/core/router.svelte";
import type { Session } from "$lib/schedule/types";
import Button from "$lib/ui/Button.svelte";
import Icon from "$lib/ui/Icon.svelte";
import PageHeader from "$lib/ui/PageHeader.svelte";
import SearchField from "$lib/ui/SearchField.svelte";
import Spinner from "$lib/ui/Spinner.svelte";
import { dateTime, dayLabel, time } from "./format";
import SessionDetail from "./SessionDetail.svelte";
import SessionItem from "./SessionItem.svelte";
import { view } from "./view.svelte";

;type $$ComponentProps =  { params: string[] };function $$render() {

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  

  let { params }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const eventId = $derived(getEvent(settings.eventId).id);
  $effect(() => {
    loadSchedule(eventId);
    loadFavorites(eventId);
  });

  // Uhr für "läuft"/"vorbei" – jede Minute aktualisieren
  let now = $state(Date.now());
  const clock = setInterval(() => (now = Date.now()), 60_000);
  onDestroy(() => clearInterval(clock));

  const sched = $derived(scheduleState.eventId === eventId ? scheduleState.schedule : null);
  const tz = $derived(sched?.timeZone ?? "Europe/Berlin");

  // Standard-Tag: heute, falls Congress läuft, sonst Tag 1
  $effect(() => {
    if (!sched || view.day !== -1) return;
    const today = sched.days.find((d) => now >= d.startMs && now < d.endMs);
    view.day = today?.index ?? sched.days[0]?.index ?? 0;
  });

  function matches(s: Session): boolean {
    if (s.day !== view.day) return false;
    if (view.room && s.room !== view.room) return false;
    if (view.onlyFavorites && favoritesEnabled() && !favorites.ids.includes(s.guid)) return false;
    const q = view.query.trim().toLowerCase();
    if (!q) return true;
    const hay = `${s.title} ${s.subtitle} ${s.persons.join(" ")} ${s.track} ${s.room}`.toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  }

  const groups = $derived.by(() => {
    if (!sched) return [];
    const out: { label: string; ms: number; items: Session[] }[] = [];
    for (const s of sched.sessions) {
      if (!matches(s)) continue;
      const last = out[out.length - 1];
      if (last && last.ms === s.startMs) last.items.push(s);
      else out.push({ label: time(s.startMs, tz), ms: s.startMs, items: [s] });
    }
    return out;
  });
  const count = $derived(groups.reduce((n, g) => n + g.items.length, 0));

  const isLive = $derived(!!sched?.days.some((d) => now >= d.startMs && now < d.endMs));
  function jumpToNow() {
    const today = sched?.days.find((d) => now >= d.startMs && now < d.endMs);
    if (today) view.day = today.index;
    requestAnimationFrame(() => {
      const target = groups.find((g) => g.items.some((s) => s.endMs > now));
      const el = target && document.getElementById(`t-${target.ms}`);
      el?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      el?.focus();
    });
  }
;
async () => {

if(params[0] === "s" && params[1]){
   { const $$_liateDnoisseS0C = __sveltets_2_ensureComponent(SessionDetail); new $$_liateDnoisseS0C({ target: __sveltets_2_any(), props: {  "guid":params[1],}});}
}else{
   { const $$_redaeHegaP0C = __sveltets_2_ensureComponent(PageHeader); const $$_redaeHegaP0 = new $$_redaeHegaP0C({ target: __sveltets_2_any(), props: { "title":t({ de: "Fahrplan", en: "Schedule" }),actions:() => { async ()/*Ωignore_positionΩ*/ => {
       { svelteHTML.createElement("button", {         "class":`icon-btn`,"aria-label":t({ de: "Fahrplan aktualisieren", en: "Refresh schedule" }),"disabled":scheduleState.loading,"onclick":() => loadSchedule(eventId, true),});
        if(scheduleState.loading){ { const $$_rennipS1C = __sveltets_2_ensureComponent(Spinner); new $$_rennipS1C({ target: __sveltets_2_any(), props: {  "size":20,}});}}else{ { const $$_nocI1C = __sveltets_2_ensureComponent(Icon); new $$_nocI1C({ target: __sveltets_2_any(), props: {  "name":`arrow-clockwise`,}});}}
       }
    };return __sveltets_2_any(0)},}});/*Ωignore_startΩ*/const {actions} = $$_redaeHegaP0.$$prop_def;/*Ωignore_endΩ*/
    
   PageHeader}

   { svelteHTML.createElement("p", {   "class":`status small muted`,"aria-live":`polite`,});
    if(scheduleState.fetchedAt){
       { const $$_nocI1C = __sveltets_2_ensureComponent(Icon); new $$_nocI1C({ target: __sveltets_2_any(), props: {  "name":`cloud-check`,}});}
      t({ de: "Offline verfügbar · Stand", en: "Available offline · as of" });
      dateTime(scheduleState.fetchedAt);
    }
    if(!favoritesEnabled()){
       { svelteHTML.createElement("span", {});  { svelteHTML.createElement("a", { "href":href("settings"),});t({ de: "Favoriten mit Hub-Token", en: "Favourites need a Hub token" }); } }
    }else{
       { svelteHTML.createElement("span", {});
        if(favorites.syncing){ t({ de: "Favoriten werden abgeglichen …", en: "Syncing favourites …" });
        } else if (favorites.syncError){  { svelteHTML.createElement("span", { "class":`err`,});t({ de: "Favoriten-Abgleich:", en: "Favourite sync:" }); favorites.syncError; }
        } else if (favorites.syncedAt){  { const $$_nocI2C = __sveltets_2_ensureComponent(Icon); new $$_nocI2C({ target: __sveltets_2_any(), props: {  "name":`arrow-left-right`,}});} t({ de: "Favoriten mit Hub abgeglichen", en: "Favourites synced with Hub" });
        }
       }
    }
    if(scheduleState.error){
       { svelteHTML.createElement("span", { "class":`err`,});t({ de: "Aktualisieren fehlgeschlagen:", en: "Update failed:" }); scheduleState.error; }
    }
   }

  if(!sched){
    if(scheduleState.loading){
       { svelteHTML.createElement("div", { "class":`center`,}); { const $$_rennipS1C = __sveltets_2_ensureComponent(Spinner); new $$_rennipS1C({ target: __sveltets_2_any(), props: {  "label":t({ de: "Fahrplan wird geladen …", en: "Loading schedule …" }),}});} }
    }else{
       { svelteHTML.createElement("p", {});t({ de: "Noch kein Fahrplan verfügbar.", en: "No schedule available yet." }); }
       { const $$_nottuB0C = __sveltets_2_ensureComponent(Button); new $$_nottuB0C({ target: __sveltets_2_any(), props: {     children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"icon":`arrow-clockwise`,"onclick":() => loadSchedule(eventId, true),}});
        t({ de: "Erneut versuchen", en: "Try again" });
       Button}
    }
  }else{
     { svelteHTML.createElement("div", { "class":`stack`,});
       { svelteHTML.createElement("div", {     "class":`days`,"role":`group`,"aria-label":t({ de: "Tag", en: "Day" }),});
           for(let d of __sveltets_2_ensureArray(sched.days)){d.index;
           { svelteHTML.createElement("button", {     "class":`chip`,"aria-pressed":view.day === d.index,"onclick":() => (view.day = d.index),});
            t({ de: "Tag", en: "Day" }); d.index + 1;
             { svelteHTML.createElement("span", { "class":`small`,});dayLabel(d.startMs, tz); }
           }
        }
       }

       { svelteHTML.createElement("div", { "class":`filters`,});
         { const $$_dleiFhcraeS2C = __sveltets_2_ensureComponent(SearchField); const $$_dleiFhcraeS2 = new $$_dleiFhcraeS2C({ target: __sveltets_2_any(), props: {     value:view.query,"placeholder":t({ de: "Titel, Person, Track …", en: "Title, person, track …" }),}});/*Ωignore_startΩ*/() => view.query = __sveltets_2_any(null);/*Ωignore_endΩ*/$$_dleiFhcraeS2.$$bindings = 'value';}
         { svelteHTML.createElement("div", { "class":`row`,});
           { svelteHTML.createElement("label", { "class":`grow`,});
             { svelteHTML.createElement("span", { "class":`sr-only`,});t({ de: "Raum", en: "Room" }); }
             { svelteHTML.createElement("select", { "bind:value":view.room,});/*Ωignore_startΩ*/() => view.room = __sveltets_2_any(null);/*Ωignore_endΩ*/
               { svelteHTML.createElement("option", {"value":"",});t({ de: "Alle Räume", en: "All rooms" }); }
                for(let r of __sveltets_2_ensureArray(sched.rooms)){ { svelteHTML.createElement("option", { "value":r,});r; }}
             }
           }
          if(favoritesEnabled()){
             { svelteHTML.createElement("button", {     "class":`chip`,"aria-pressed":view.onlyFavorites,"onclick":() => (view.onlyFavorites = !view.onlyFavorites),});
               { const $$_nocI4C = __sveltets_2_ensureComponent(Icon); new $$_nocI4C({ target: __sveltets_2_any(), props: {  "name":`star-fill`,}});} t({ de: "Favoriten", en: "Favourites" });
             }
          }
          if(isLive){
             { svelteHTML.createElement("button", {   "class":`chip`,"onclick":jumpToNow,}); { const $$_nocI4C = __sveltets_2_ensureComponent(Icon); new $$_nocI4C({ target: __sveltets_2_any(), props: {  "name":`clock`,}});} t({ de: "Jetzt", en: "Now" }); }
          }
         }
       }

       { svelteHTML.createElement("p", { "class":`small muted`,});count; t({ de: "Einträge", en: "entries" }); }

         for(let g of __sveltets_2_ensureArray(groups)){g.ms;
         { svelteHTML.createElement("section", { "aria-labelledby":`t-${g.ms}`,});
           { svelteHTML.createElement("h2", {     "class":`time`,"id":`t-${g.ms}`,"tabindex":-1,});g.label; }
           { svelteHTML.createElement("ul", { "class":`list`,});
               for(let s of __sveltets_2_ensureArray(g.items)){s.guid;
               { const $$_metInoisseS3C = __sveltets_2_ensureComponent(SessionItem); new $$_metInoisseS3C({ target: __sveltets_2_any(), props: {   s,tz,now,}});}
            }
           }
         }
      }
         { svelteHTML.createElement("p", { "class":`muted`,});t({ de: "Keine passenden Einträge.", en: "No matching entries." }); }
      
     }
  }
}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const SchedulePage__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type SchedulePage__SvelteComponent_ = ReturnType<typeof SchedulePage__SvelteComponent_>;
/*Ωignore_endΩ*/export default SchedulePage__SvelteComponent_;