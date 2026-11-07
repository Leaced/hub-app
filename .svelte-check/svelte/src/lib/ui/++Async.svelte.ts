///<reference types="svelte" />
;
import type { Snippet } from "svelte";
import { t } from "$lib/core/i18n";
import Button from "./Button.svelte";
import Spinner from "./Spinner.svelte";
function $$render<T>() {

  
  
  
  ;type $$ComponentProps =  { load: () => Promise<T>; children: Snippet<[T]> };

  let { load, children }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  let state = $state<{ status: "loading" } | { status: "ok"; data: T } | { status: "error"; error: string }>({
    status: "loading",
  });

  async function run() {
    state = { status: "loading" };
    try {
      state = { status: "ok", data: await load() };
    } catch (e) {
      state = { status: "error", error: e instanceof Error ? e.message : String(e) };
    }
  }

  $effect(() => {
    run();
  });
;
async () => {


if(state.status === "loading"){
   { svelteHTML.createElement("div", { "class":`loading`,}); { const $$_rennipS1C = __sveltets_2_ensureComponent(Spinner); new $$_rennipS1C({ target: __sveltets_2_any(), props: {  "label":t({ de: "Lädt …", en: "Loading …" }),}});} }
} else if (state.status === "error"){
   { svelteHTML.createElement("div", {   "class":`stack`,"role":`alert`,});
     { svelteHTML.createElement("p", {});t({ de: "Konnte nicht geladen werden:", en: "Could not load:" });  { svelteHTML.createElement("span", { "class":`muted`,});state.error; } }
     { svelteHTML.createElement("div", {}); { const $$_nottuB2C = __sveltets_2_ensureComponent(Button); new $$_nottuB2C({ target: __sveltets_2_any(), props: {     children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"icon":`arrow-clockwise`,"onclick":run,}});t({ de: "Nochmal", en: "Retry" }); Button} }
   }
}else{
  ;__sveltets_2_ensureSnippet(children(state.data));
}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
class __sveltets_Render<T> {
    props(): ReturnType<typeof $$render<T>>['props'] { return null as any; }
    events(): ReturnType<typeof $$render<T>>['events'] { return null as any; }
    slots(): ReturnType<typeof $$render<T>>['slots'] { return null as any; }
    bindings() { return __sveltets_$$bindings(''); }
    exports() { return {}; }
}

interface $$IsomorphicComponent {
    new <T>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & { $$bindings?: ReturnType<__sveltets_Render<T>['bindings']> } & ReturnType<__sveltets_Render<T>['exports']>;
    <T>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}
const Async__SvelteComponent_: $$IsomorphicComponent = null as any;
/*Ωignore_startΩ*/type Async__SvelteComponent_<T> = InstanceType<typeof Async__SvelteComponent_<T>>;
/*Ωignore_endΩ*/export default Async__SvelteComponent_;