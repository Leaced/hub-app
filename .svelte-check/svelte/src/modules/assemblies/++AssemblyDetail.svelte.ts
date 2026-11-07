///<reference types="svelte" />
;
import { getAssembly, listBadges } from "$lib/api/hub";
import { getEvent } from "$lib/config/events";
import { pickTranslated, t } from "$lib/core/i18n";
import { href } from "$lib/core/router.svelte";
import { settings } from "$lib/core/settings.svelte";
import { openExternal, openHubPage } from "$lib/hub/web";
import Async from "$lib/ui/Async.svelte";
import Button from "$lib/ui/Button.svelte";
import Icon from "$lib/ui/Icon.svelte";
import PageHeader from "$lib/ui/PageHeader.svelte";
import BadgeTile from "../badges/BadgeTile.svelte";

;type $$ComponentProps =  { id: string };function $$render() {

  
  
  
  
  
  
  
  
  
  
  

  let { id }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const load = async () => {
    const [assembly, badges] = await Promise.all([getAssembly(id), listBadges(id).catch(() => [])]);
    return { assembly, badges };
  };
;
async () => {

 { const $$_cnysA0C = __sveltets_2_ensureComponent(Async); const $$_cnysA0 = new $$_cnysA0C({ target: __sveltets_2_any(), props: {load,children:({ assembly, badges }) => { async ()/*Ωignore_positionΩ*/ => {
     { const $$_redaeHegaP0C = __sveltets_2_ensureComponent(PageHeader); new $$_redaeHegaP0C({ target: __sveltets_2_any(), props: {    "title":assembly.name,"back":href("assemblies"),}});}
     { svelteHTML.createElement("div", { "class":`stack`,});
      if(assembly.banner_image?.url){
         { svelteHTML.createElement("img", {      "class":`banner`,"src":assembly.banner_image.url,"alt":"","loading":`lazy`,});}
      }
      if(assembly.assembly_location){ { svelteHTML.createElement("p", {}); { const $$_nocI2C = __sveltets_2_ensureComponent(Icon); new $$_nocI2C({ target: __sveltets_2_any(), props: {  "name":`geo-alt`,}});} assembly.assembly_location; }}
      if(assembly.description){ { svelteHTML.createElement("p", { "class":`desc`,});pickTranslated(assembly.description); }}
      if(assembly.tags?.length){ { svelteHTML.createElement("p", { "class":`muted small`,}); assembly.tags.join(" #"); }}

      if(assembly.links?.length){
         { svelteHTML.createElement("ul", { "class":`links`,});
            for(let link of __sveltets_2_ensureArray(assembly.links)){
             { svelteHTML.createElement("li", {}); { svelteHTML.createElement("button", {   "class":`linkbtn`,"onclick":() => openExternal(link.url),}); { const $$_nocI4C = __sveltets_2_ensureComponent(Icon); new $$_nocI4C({ target: __sveltets_2_any(), props: {  "name":`box-arrow-up-right`,}});} link.title || link.url; } }
          }
         }
      }

      if(badges.length){
         { svelteHTML.createElement("h2", {});t({ de: "Badges", en: "Badges" }); }
         { svelteHTML.createElement("div", { "class":`badges`,});
             for(let b of __sveltets_2_ensureArray(badges)){b.id; { const $$_eliTegdaB2C = __sveltets_2_ensureComponent(BadgeTile); new $$_eliTegdaB2C({ target: __sveltets_2_any(), props: {  "badge":b,}});}}
         }
      }

       { svelteHTML.createElement("div", {});
         { const $$_nottuB2C = __sveltets_2_ensureComponent(Button); new $$_nottuB2C({ target: __sveltets_2_any(), props: {       children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"icon":`globe`,"onclick":() => openHubPage(`${getEvent(settings.eventId).hubBase}/${settings.lang}/assembly/${assembly.slug}/`),}});
          t({ de: "Im Hub öffnen", en: "Open in Hub" });
         Button}
       }
     }
  };return __sveltets_2_any(0)},}});/*Ωignore_startΩ*/const {children} = $$_cnysA0.$$prop_def;/*Ωignore_endΩ*/
  
 Async}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const AssemblyDetail__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type AssemblyDetail__SvelteComponent_ = ReturnType<typeof AssemblyDetail__SvelteComponent_>;
/*Ωignore_endΩ*/export default AssemblyDetail__SvelteComponent_;