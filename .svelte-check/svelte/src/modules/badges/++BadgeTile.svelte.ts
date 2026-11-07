///<reference types="svelte" />
;
import type { Badge } from "$lib/api/types";
import { pickTranslated } from "$lib/core/i18n";
import Icon from "$lib/ui/Icon.svelte";

;type $$ComponentProps =  { badge: Badge; owned?: boolean };function $$render() {

  
  
  

  let { badge, owned = false }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
  let open = $state(false);
;
async () => {

 { svelteHTML.createElement("button", {     "class":`tile`,"onclick":() => (open = !open),"aria-expanded":open,});owned;
   { svelteHTML.createElement("div", { "class":`art`,});
    if(badge.image?.url){
       { svelteHTML.createElement("img", {    "src":badge.image.url,"alt":"","loading":`lazy`,});}
    }else{
       { const $$_nocI2C = __sveltets_2_ensureComponent(Icon); new $$_nocI2C({ target: __sveltets_2_any(), props: {  "name":badge.symbol || "award",}});}
    }
   }
   { svelteHTML.createElement("strong", { "class":`name`,});badge.name; }
  if(open){
    if(badge.description){ { svelteHTML.createElement("span", { "class":`small`,});pickTranslated(badge.description); }}
    if(badge.location){ { svelteHTML.createElement("span", { "class":`small muted`,}); { const $$_nocI2C = __sveltets_2_ensureComponent(Icon); new $$_nocI2C({ target: __sveltets_2_any(), props: {  "name":`geo-alt`,}});} badge.location; }}
  }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const BadgeTile__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type BadgeTile__SvelteComponent_ = ReturnType<typeof BadgeTile__SvelteComponent_>;
/*Ωignore_endΩ*/export default BadgeTile__SvelteComponent_;