///<reference types="svelte" />
;
import { tick } from "svelte";
import { AUTO_EVENT, getEvent, getEvents } from "$lib/config/events";
import { t, type Text } from "$lib/core/i18n";
import { navigate } from "$lib/core/router.svelte";
import { settings, updateSettings } from "$lib/core/settings.svelte";
import { hubLinks } from "$lib/hub/links";
import { openHubPage } from "$lib/hub/web";
import { THEMES } from "$themes/index";
import Icon from "./Icon.svelte";
;

  interface Option {
    label: string;
    icon?: string;
    selected?: boolean;
    external?: boolean;
    run: () => void;
  };;
  interface Tile {
    id: string;
    label: Text;
    icon: string;
    /** Direkte Aktion statt Menü */
    run?: () => void;
    options?: () => Option[];
  };
;type $$ComponentProps =  { onaction?: () => void };function $$render() {

  
  
  
  
  
  
  
  
  

  let { onaction }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();



  const event = $derived(getEvent(settings.eventId));
  const links = $derived(hubLinks(event, settings.lang));

  function web(url: string) {
    onaction?.();
    openHubPage(url);
  }
  function go(module: string) {
    onaction?.();
    navigate(module);
  }

  const tiles: Tile[] = [
    {
      id: "theme",
      label: { de: "Design", en: "Theme" },
      icon: "palette",
      options: () => [
        { label: t({ de: "Passend zur Veranstaltung", en: "Match event" }), selected: settings.theme === "event", run: () => updateSettings({ theme: "event" }) },
        { label: t({ de: "Hell/Dunkel wie System", en: "Light/dark like system" }), selected: settings.theme === "auto", run: () => updateSettings({ theme: "auto" }) },
        ...THEMES.map((th) => ({ label: th.label, selected: settings.theme === th.id, run: () => updateSettings({ theme: th.id }) })),
      ],
    },
    {
      id: "create",
      label: { de: "Erstellen", en: "Create" },
      icon: "plus-circle",
      options: () => [
        { label: "Assembly", icon: "people-fill", external: true, run: () => web(links.createAssembly) },
        { label: t({ de: "Projekt", en: "Project" }), icon: "hammer", external: true, run: () => web(links.createProject) },
        { label: t({ de: "Self-organized Session", en: "Self-organized session" }), icon: "calendar-plus", external: true, run: () => web(links.createSession) },
      ],
    },
    { id: "messages", label: { de: "Nachrichten", en: "Messages" }, icon: "envelope", run: () => web(links.messages) },
    {
      id: "event",
      label: { de: "Veranstaltung", en: "Event" },
      icon: "grid-3x3-gap",
      options: () => [
        {
          label: `${t({ de: "Automatisch", en: "Automatic" })} (${getEvent(AUTO_EVENT).name})`,
          selected: settings.eventId === AUTO_EVENT,
          run: () => updateSettings({ eventId: AUTO_EVENT }),
        },
        ...getEvents().map((ev) => ({
          label: ev.motto ? `${ev.name} – ${ev.motto}` : ev.name,
          selected: settings.eventId === ev.id,
          run: () => updateSettings({ eventId: ev.id }),
        })),
        { label: "Backoffice", icon: "tools", external: true, run: () => web(links.backoffice) },
      ],
    },
    {
      id: "lang",
      label: { de: "Sprache", en: "Language" },
      icon: "translate",
      options: () => [
        { label: t({ de: "Wie System", en: "System default" }), selected: settings.language === "auto", run: () => updateSettings({ language: "auto" }) },
        { label: "Deutsch", selected: settings.language === "de", run: () => updateSettings({ language: "de" }) },
        { label: "English", selected: settings.language === "en", run: () => updateSettings({ language: "en" }) },
      ],
    },
    {
      id: "account",
      label: { de: "Konto", en: "Account" },
      icon: "person-circle",
      options: () => [
        { label: t({ de: "Mein Hub-Profil", en: "My Hub profile" }), icon: "person", external: true, run: () => web(links.profile) },
        { label: t({ de: "Meine Badges", en: "My badges" }), icon: "award", run: () => go("badges") },
        { label: t({ de: "App-Einstellungen", en: "App settings" }), icon: "gear", run: () => go("settings") },
        { label: t({ de: "Konto & API-Tokens", en: "Account & API tokens" }), icon: "key", external: true, run: () => web(links.apiTokens) },
        { label: t({ de: "Anmelden", en: "Log in" }), icon: "box-arrow-in-right", external: true, run: () => web(links.login) },
      ],
    },
  ];

  let openId = $state<string | null>(null);
  let panel: HTMLUListElement | undefined = $state();
  const openTile = $derived(tiles.find((x) => x.id === openId));

  async function toggle(tile: Tile) {
    if (tile.run) {
      openId = null;
      tile.run();
      return;
    }
    openId = openId === tile.id ? null : tile.id;
    await tick();
    panel?.querySelector<HTMLElement>("button")?.focus();
  }

  function choose(o: Option) {
    o.run();
    if (o.external) openId = null;
  }

  let query = $state("");
;
async () => {


 { svelteHTML.createElement("div", { "class":`tiles`,});
     for(let tile of __sveltets_2_ensureArray(tiles)){tile.id;
     { svelteHTML.createElement("button", {          "class":`tile`,"aria-expanded":tile.options ? openId === tile.id : undefined,"aria-controls":tile.options ? "hub-tile-panel" : undefined,"onclick":() => toggle(tile),});openId === tile.id;
       { const $$_nocI2C = __sveltets_2_ensureComponent(Icon); new $$_nocI2C({ target: __sveltets_2_any(), props: {  "name":tile.icon,}});}
       { svelteHTML.createElement("span", { "class":`label`,});t(tile.label); }
     }
  }
 }

if(openTile?.options){
   { const $$_ul0 = svelteHTML.createElement("ul", {        "id":`hub-tile-panel`,"class":`panel`,"aria-label":t(openTile.label),});panel = $$_ul0;
      for(let o of __sveltets_2_ensureArray(openTile.options())){
       { svelteHTML.createElement("li", {});
         { svelteHTML.createElement("button", {         "class":`option`,"aria-pressed":o.selected === undefined ? undefined : o.selected,"onclick":() => choose(o),"onkeydown":(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              openId = null;
            }
          },});
          if(o.selected){ { const $$_nocI3C = __sveltets_2_ensureComponent(Icon); new $$_nocI3C({ target: __sveltets_2_any(), props: {  "name":`check2`,}});}} else if (o.icon){ { const $$_nocI3C = __sveltets_2_ensureComponent(Icon); new $$_nocI3C({ target: __sveltets_2_any(), props: {  "name":o.icon,}});}}else{ { svelteHTML.createElement("span", { "class":`spacer`,}); }}
           { svelteHTML.createElement("span", { "class":`grow`,});o.label; }
          if(o.external){ { svelteHTML.createElement("span", { "class":`ext`,}); { const $$_nocI4C = __sveltets_2_ensureComponent(Icon); new $$_nocI4C({ target: __sveltets_2_any(), props: {  "name":`box-arrow-up-right`,}});} }}
         }
       }
    }
   }
}

  { svelteHTML.createElement("form", {      "class":`search`,"role":`search`,"onsubmit":(e) => {
    e.preventDefault();
    if (query.trim()) web(links.search(query.trim()));
  },});
   { svelteHTML.createElement("label", {   "class":`sr-only`,"for":`hub-search`,});t({ de: "Im Hub suchen", en: "Search the Hub" }); }
   { svelteHTML.createElement("input", {        "id":`hub-search`,"type":`search`,"bind:value":query,"placeholder":t({ de: "Suche", en: "Search" }),});/*Ωignore_startΩ*/() => query = __sveltets_2_any(null);/*Ωignore_endΩ*/}
   { svelteHTML.createElement("button", {   "type":`submit`,"aria-label":t({ de: "Suchen", en: "Search" }),}); { const $$_nocI2C = __sveltets_2_ensureComponent(Icon); new $$_nocI2C({ target: __sveltets_2_any(), props: {  "name":`search`,}});} }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const HubTiles__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type HubTiles__SvelteComponent_ = ReturnType<typeof HubTiles__SvelteComponent_>;
/*Ωignore_endΩ*/export default HubTiles__SvelteComponent_;