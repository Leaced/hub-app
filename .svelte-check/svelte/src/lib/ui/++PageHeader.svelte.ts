///<reference types="svelte" />
;
import type { Snippet } from "svelte";
import Icon from "./Icon.svelte";
import { t } from "$lib/core/i18n";

;type $$ComponentProps =  { title: string; back?: string; actions?: Snippet };function $$render() {

  
  
  
  let { title, back, actions }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
;
async () => {

 { svelteHTML.createElement("header", { "class":`page-header row`,});
  if(back){ { svelteHTML.createElement("a", {     "class":`back`,"href":back,"aria-label":t({ de: "Zurück", en: "Back" }),}); { const $$_nocI2C = __sveltets_2_ensureComponent(Icon); new $$_nocI2C({ target: __sveltets_2_any(), props: {  "name":`arrow-left`,}});} }}
   { svelteHTML.createElement("h1", {   "class":`grow`,"tabindex":-1,});title; }
  if(actions){;__sveltets_2_ensureSnippet(actions());}
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const PageHeader__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type PageHeader__SvelteComponent_ = ReturnType<typeof PageHeader__SvelteComponent_>;
/*Ωignore_endΩ*/export default PageHeader__SvelteComponent_;