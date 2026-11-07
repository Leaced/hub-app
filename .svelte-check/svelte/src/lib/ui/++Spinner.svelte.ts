///<reference types="svelte" />
;
;type $$ComponentProps =  { label?: string; size?: number };function $$render() {

  let { label = "", size = 28 }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
;
async () => {


 { svelteHTML.createElement("div", {     "class":`spinner-wrap`,"role":`status`,"aria-live":`polite`,});
   { svelteHTML.createElement("span", {     "class":`spinner`,"aria-hidden":`true`,});__sveltets_2_ensureType(String, Number, `${size} `);__sveltets_2_ensureType(String, Number, `${size} `); }
  if(label){ { svelteHTML.createElement("span", { "class":`label`,});label; }}else{ { svelteHTML.createElement("span", { "class":`sr-only`,});  }}
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Spinner__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Spinner__SvelteComponent_ = ReturnType<typeof Spinner__SvelteComponent_>;
/*Ωignore_endΩ*/export default Spinner__SvelteComponent_;