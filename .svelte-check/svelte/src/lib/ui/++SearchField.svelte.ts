///<reference types="svelte" />
;
import Icon from "./Icon.svelte";

;type $$ComponentProps =  { value?: string; placeholder?: string };function $$render() {

  
  let { value = $bindable(""), placeholder = "" }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props()/*Ωignore_startΩ*/;value;/*Ωignore_endΩ*/;
;
async () => {

 { svelteHTML.createElement("label", { "class":`search`,});
   { const $$_nocI1C = __sveltets_2_ensureComponent(Icon); new $$_nocI1C({ target: __sveltets_2_any(), props: {  "name":`search`,}});}
   { svelteHTML.createElement("span", { "class":`sr-only`,});placeholder; }
   { svelteHTML.createElement("input", {      "type":`search`,"bind:value":value,placeholder,"autocomplete":`off`,});/*Ωignore_startΩ*/() => value = __sveltets_2_any(null);/*Ωignore_endΩ*/}
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings('value'), slots: {}, events: {} }}
const SearchField__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type SearchField__SvelteComponent_ = ReturnType<typeof SearchField__SvelteComponent_>;
/*Ωignore_endΩ*/export default SearchField__SvelteComponent_;