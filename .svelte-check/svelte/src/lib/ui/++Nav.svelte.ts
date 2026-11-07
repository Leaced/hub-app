///<reference types="svelte" />
;
import { getEvent } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { SECTIONS, type AppModule } from "$lib/core/modules";
import { href, route } from "$lib/core/router.svelte";
import { settings } from "$lib/core/settings.svelte";
import { openHubPage } from "$lib/hub/web";
import Icon from "./Icon.svelte";
import HubTiles from "./HubTiles.svelte";
import { tick } from "svelte";

;type $$ComponentProps =  { modules: AppModule[] };function $$render() {

  
  
  
  
  
  
  
  
  

  let { modules }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
  let open = $state(false);
  let menuBtn: HTMLButtonElement | undefined = $state();
  let menuEl: HTMLElement | undefined = $state();
  const narrow = () => matchMedia("(max-width: 899px)").matches;

  const event = $derived(getEvent(settings.eventId));
  const current = $derived(modules.find((m) => m.id === (route.module || "home")));
  const sections = $derived(
    SECTIONS.map((s) => ({ ...s, items: modules.filter((m) => m.section === s.id) })).filter((s) => s.items.length),
  );

  function activate(m: AppModule, e: MouseEvent) {
    open = false;
    if (m.kind === "web") {
      e.preventDefault();
      openHubPage(m.url(event, settings.lang));
    }
  }

  // Menü schließen, wenn sich die Route ändert.
  $effect(() => {
    void route.module;
    open = false;
  });

  // Barrierefreiheit: Bei offenem Menü ist der Rest der Seite inaktiv (inert),
  // der Fokus springt ins Menü und beim Schließen zurück auf den Menü-Knopf.
  $effect(() => {
    if (!narrow()) return;
    const main = document.getElementById("main");
    if (open) {
      main?.setAttribute("inert", "");
      tick().then(() => menuEl?.querySelector<HTMLElement>("a, button")?.focus());
    } else {
      main?.removeAttribute("inert");
      if (menuEl?.contains(document.activeElement)) menuBtn?.focus();
    }
  });

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && open) {
      open = false;
      menuBtn?.focus();
    }
  }
;
async () => {


 { svelteHTML.createElement("svelte:window", { onkeydown,});}

 { svelteHTML.createElement("header", { "class":`topbar`,});
   { const $$_button1 = svelteHTML.createElement("button", {           "class":`menu-btn`,"aria-label":t({ de: "Menü", en: "Menu" }),"aria-expanded":open,"aria-controls":`side-menu`,"onclick":() => (open = !open),});menuBtn = $$_button1;
     { const $$_nocI2C = __sveltets_2_ensureComponent(Icon); new $$_nocI2C({ target: __sveltets_2_any(), props: {  "name":open ? "x-lg" : "list",}});}
   }
   { svelteHTML.createElement("a", {   "class":`title`,"href":href("home"),});event.name; }
 }

if(open){
   { svelteHTML.createElement("button", {     "class":`backdrop`,"aria-label":t({ de: "Menü schließen", en: "Close menu" }),"onclick":() => (open = false),}); }
}

 { const $$_nav0 = svelteHTML.createElement("nav", {       "id":`side-menu`,"class":`menu`,"aria-label":t({ de: "Hauptmenü", en: "Main menu" }),});menuEl = $$_nav0;open;
   { svelteHTML.createElement("a", {     "class":`brand`,"href":href("home"),"onclick":() => (open = false),});
     { svelteHTML.createElement("span", { "class":`event`,});event.name; }
    if(event.motto){ { svelteHTML.createElement("span", { "class":`motto`,});event.motto; }}
   }
   { svelteHTML.createElement("div", { "class":`hub-tiles`,}); { const $$_seliTbuH2C = __sveltets_2_ensureComponent(HubTiles); new $$_seliTbuH2C({ target: __sveltets_2_any(), props: {  "onaction":() => (open = false),}});} }
     for(let s of __sveltets_2_ensureArray(sections)){s.id;
     { svelteHTML.createElement("p", { "class":`category`,});t(s.title); }
     { svelteHTML.createElement("ul", {});
         for(let m of __sveltets_2_ensureArray(s.items)){m.id;
         { svelteHTML.createElement("li", {});
           { svelteHTML.createElement("a", {          "href":m.kind === "native" ? href(m.id) : "#","class":`item`,"aria-current":current?.id === m.id ? "page" : undefined,"onclick":(e) => activate(m, e),});current?.id === m.id;
             { const $$_nocI4C = __sveltets_2_ensureComponent(Icon); new $$_nocI4C({ target: __sveltets_2_any(), props: {  "name":m.icon,}});}
             { svelteHTML.createElement("span", { "class":`grow`,});t(m.title); }
            if(m.kind === "web"){ { svelteHTML.createElement("span", {   "class":`ext`,"title":`Hub`,}); { const $$_nocI5C = __sveltets_2_ensureComponent(Icon); new $$_nocI5C({ target: __sveltets_2_any(), props: {  "name":`box-arrow-up-right`,}});} }}
           }
         }
      }
     }
  }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Nav__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Nav__SvelteComponent_ = ReturnType<typeof Nav__SvelteComponent_>;
/*Ωignore_endΩ*/export default Nav__SvelteComponent_;