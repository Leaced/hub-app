///<reference types="svelte" />
;
import { t } from "$lib/core/i18n";
import Icon from "$lib/ui/Icon.svelte";
import { favorites, toggleFavorite } from "$lib/schedule/sync.svelte";

;type $$ComponentProps =  { guid: string; title: string };function $$render() {

  
  
  

  let { guid, title }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
  const on = $derived(favorites.ids.includes(guid));
;
async () => {

  { svelteHTML.createElement("button", {         "class":`fav`,"aria-pressed":on,"aria-label":t({ de: `Favorit: ${title}`, en: `Favourite: ${title}` }),"onclick":() => toggleFavorite(guid),});on;
   { const $$_nocI1C = __sveltets_2_ensureComponent(Icon); new $$_nocI1C({ target: __sveltets_2_any(), props: {  "name":on ? "star-fill" : "star",}});}
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const FavoriteButton__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type FavoriteButton__SvelteComponent_ = ReturnType<typeof FavoriteButton__SvelteComponent_>;
/*Ωignore_endΩ*/export default FavoriteButton__SvelteComponent_;