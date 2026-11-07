///<reference types="svelte" />
;
import type { Snippet } from "svelte";

;type $$ComponentProps =  { href?: string; onclick?: () => void; children: Snippet };function $$render() {

  
  let { href, onclick, children }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
;
async () => {

if(href){
   { svelteHTML.createElement("a", {  "class":`card interactive`,href,});;__sveltets_2_ensureSnippet(children()); }
} else if (onclick){
   { svelteHTML.createElement("button", {  "class":`card interactive`,onclick,});;__sveltets_2_ensureSnippet(children()); }
}else{
   { svelteHTML.createElement("div", { "class":`card`,});;__sveltets_2_ensureSnippet(children()); }
}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Card__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Card__SvelteComponent_ = ReturnType<typeof Card__SvelteComponent_>;
/*Ωignore_endΩ*/export default Card__SvelteComponent_;