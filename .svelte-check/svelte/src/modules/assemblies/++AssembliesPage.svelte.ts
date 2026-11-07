///<reference types="svelte" />
;
import { listAssemblies } from "$lib/api/hub";
import type { Assembly } from "$lib/api/types";
import { t } from "$lib/core/i18n";
import { href } from "$lib/core/router.svelte";
import Async from "$lib/ui/Async.svelte";
import Card from "$lib/ui/Card.svelte";
import Icon from "$lib/ui/Icon.svelte";
import PageHeader from "$lib/ui/PageHeader.svelte";
import SearchField from "$lib/ui/SearchField.svelte";
import AssemblyDetail from "./AssemblyDetail.svelte";

;type $$ComponentProps =  { params: string[] };function $$render() {

  
  
  
  
  
  
  
  
  
  

  let { params }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
  let query = $state("");

  function matches(a: Assembly, q: string): boolean {
    if (!q) return true;
    const hay = [a.name, a.slug, a.assembly_location ?? "", ...(a.tags ?? [])].join(" ").toLowerCase();
    return q
      .toLowerCase()
      .split(/\s+/)
      .every((w) => hay.includes(w));
  }
;
async () => {

if(params[0]){
   { const $$_liateDylbmessA0C = __sveltets_2_ensureComponent(AssemblyDetail); new $$_liateDylbmessA0C({ target: __sveltets_2_any(), props: {  "id":params[0],}});}
}else{
   { const $$_redaeHegaP0C = __sveltets_2_ensureComponent(PageHeader); new $$_redaeHegaP0C({ target: __sveltets_2_any(), props: {  "title":t({ de: "Assemblies", en: "Assemblies" }),}});}
   { svelteHTML.createElement("div", { "class":`stack`,});
     { const $$_dleiFhcraeS1C = __sveltets_2_ensureComponent(SearchField); const $$_dleiFhcraeS1 = new $$_dleiFhcraeS1C({ target: __sveltets_2_any(), props: {     value:query,"placeholder":t({ de: "Suchen (Name, Ort, Tag)", en: "Search (name, location, tag)" }),}});/*Ωignore_startΩ*/() => query = __sveltets_2_any(null);/*Ωignore_endΩ*/$$_dleiFhcraeS1.$$bindings = 'value';}
     { const $$_cnysA1C = __sveltets_2_ensureComponent(Async); const $$_cnysA1 = new $$_cnysA1C({ target: __sveltets_2_any(), props: { "load":listAssemblies,children:(list) => { async ()/*Ωignore_positionΩ*/ => {
        const shown = list.filter((a) => matches(a, query));
         { svelteHTML.createElement("p", { "class":`muted small`,});shown.length;  list.length; }
         { svelteHTML.createElement("ul", { "class":`list`,});
             for(let a of __sveltets_2_ensureArray(shown)){a.id;
             { svelteHTML.createElement("li", {});
               { const $$_draC2C = __sveltets_2_ensureComponent(Card); new $$_draC2C({ target: __sveltets_2_any(), props: { children:() => { return __sveltets_2_any(0); },"href":href("assemblies", a.id),}});
                 { svelteHTML.createElement("div", { "class":`row`,});
                   { svelteHTML.createElement("strong", { "class":`grow`,});a.name; }
                  if(a.is_official){ { const $$_nocI4C = __sveltets_2_ensureComponent(Icon); new $$_nocI4C({ target: __sveltets_2_any(), props: {    "name":`patch-check-fill`,"label":`offiziell`,}});}}
                 }
                if(a.assembly_location){ { svelteHTML.createElement("div", { "class":`muted small`,}); { const $$_nocI4C = __sveltets_2_ensureComponent(Icon); new $$_nocI4C({ target: __sveltets_2_any(), props: {  "name":`geo-alt`,}});} a.assembly_location; }}
               Card}
             }
          }
         }
      };return __sveltets_2_any(0)},}});/*Ωignore_startΩ*/const {children} = $$_cnysA1.$$prop_def;/*Ωignore_endΩ*/
      
     Async}
   }
}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const AssembliesPage__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type AssembliesPage__SvelteComponent_ = ReturnType<typeof AssembliesPage__SvelteComponent_>;
/*Ωignore_endΩ*/export default AssembliesPage__SvelteComponent_;