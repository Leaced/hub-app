///<reference types="svelte" />
;
import type { Snippet } from "svelte";
import Icon from "./Icon.svelte";

;type $$ComponentProps =  {
    variant?: "primary" | "secondary" | "ghost" | "danger";
    icon?: string;
    type?: "button" | "submit";
    disabled?: boolean;
    onclick?: (e: MouseEvent) => void;
    children?: Snippet;
  };function $$render() {

  
  

  let {
    variant = "primary",
    icon,
    type = "button",
    disabled = false,
    onclick,
    children,
  }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
;
async () => {

 { svelteHTML.createElement("button", {    "class":`btn ${variant}`,type,disabled,onclick,});
  if(icon){ { const $$_nocI1C = __sveltets_2_ensureComponent(Icon); new $$_nocI1C({ target: __sveltets_2_any(), props: {  "name":icon,}});}}
  if(children){ { svelteHTML.createElement("span", {});;__sveltets_2_ensureSnippet(children()); }}
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Button__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Button__SvelteComponent_ = ReturnType<typeof Button__SvelteComponent_>;
/*Ωignore_endΩ*/export default Button__SvelteComponent_;