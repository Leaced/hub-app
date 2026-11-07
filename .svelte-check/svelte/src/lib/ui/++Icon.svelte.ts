///<reference types="svelte" />
;
;type $$ComponentProps =  { name: string; label?: string };function $$render() {

  let { name, label = "" }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
;
async () => {


 { svelteHTML.createElement("i", {       "class":`bi bi-${name}`,"aria-hidden":label ? undefined : "true","aria-label":label || undefined,"role":label ? "img" : undefined,}); }
};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Icon__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Icon__SvelteComponent_ = ReturnType<typeof Icon__SvelteComponent_>;
/*Ωignore_endΩ*/export default Icon__SvelteComponent_;