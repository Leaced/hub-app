///<reference types="svelte" />
;
import { sortModules, type AppModule } from "$lib/core/modules";
import { platform, systemFontScale, type Platform } from "$lib/core/platform";
import { getModules } from "$lib/core/registry";
import { getEvent } from "$lib/config/events";
import { navigate, route } from "$lib/core/router.svelte";
import { settings } from "$lib/core/settings.svelte";
import { t } from "$lib/core/i18n";
import Nav from "$lib/ui/Nav.svelte";
import SetupDialog from "$lib/ui/SetupDialog.svelte";
import { tick } from "svelte";
import { applyTheme, resolveTheme } from "$themes/index";
function $$render() {

  
  
  
  
  
  
  
  
  
  
  

  let currentPlatform = $state<Platform>("web");
  platform().then((p) => (currentPlatform = p));

  const modules = $derived<AppModule[]>(sortModules(getModules(getEvent(settings.eventId).id), currentPlatform));
  const active = $derived(modules.find((m) => m.id === (route.module || "home")));

  $effect(() => {
    applyTheme(resolveTheme(settings.theme, settings.eventId));
    document.documentElement.lang = settings.lang;
    // Alle Größen sind in rem → skaliert die ganze Oberfläche mit.
    // System-Schriftgröße (Android) × eigene Einstellung der App.
    document.documentElement.style.fontSize = `${Math.round(systemFontScale() * (settings.fontScale || 1) * 100)}%`;
  });

  // Barrierefreiheit: Bei Seitenwechsel Fokus auf die Überschrift setzen und ansagen.
  let announcement = $state("");
  let firstRender = true;
  $effect(() => {
    const title = active ? t(active.title) : "";
    void route.params.join("/");
    if (firstRender) {
      firstRender = false;
      return;
    }
    tick().then(() => {
      const h1 = document.querySelector<HTMLElement>("main h1");
      h1?.focus();
      announcement = h1?.textContent?.trim() || title;
    });
  });

  // System-Hell/Dunkel-Wechsel beachten, wenn "auto" gewählt ist.
  $effect(() => {
    const mq = matchMedia("(prefers-color-scheme: light)");
    const onChange = () => settings.theme === "auto" && applyTheme(resolveTheme("auto", settings.eventId));
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  });

  // Unbekannte Route oder Web-Modul als Route → zur Startseite.
  $effect(() => {
    if (route.module && (!active || active.kind !== "native")) navigate("home");
  });
;
async () => {

 { svelteHTML.createElement("a", {     "class":`skip-link`,"href":`#main`,"onclick":(e) => (e.preventDefault(), document.getElementById("main")?.focus()),});
  t({ de: "Zum Inhalt springen", en: "Skip to content" });
 }

 { const $$_vaN0C = __sveltets_2_ensureComponent(Nav); new $$_vaN0C({ target: __sveltets_2_any(), props: { modules,}});}

 { svelteHTML.createElement("p", {   "class":`sr-only`,"aria-live":`polite`,});announcement; }

 { const $$_golaiDputeS0C = __sveltets_2_ensureComponent(SetupDialog); new $$_golaiDputeS0C({ target: __sveltets_2_any(), props: {}});}

 { svelteHTML.createElement("main", {     "class":`content`,"id":`main`,"tabindex":-1,});
  if(active && active.kind === "native"){
    const Page = active.component;
    active.id; {
       { const $$_egaP1C = __sveltets_2_ensureComponent(Page); new $$_egaP1C({ target: __sveltets_2_any(), props: {  "params":route.params,}});}
    }
  }else{
     { svelteHTML.createElement("p", { "class":`muted`,});t({ de: "Seite nicht gefunden.", en: "Page not found." }); }
  }
 }


};
return { props: {} as Record<string, never>, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const App__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type App__SvelteComponent_ = ReturnType<typeof App__SvelteComponent_>;
/*Ωignore_endΩ*/export default App__SvelteComponent_;