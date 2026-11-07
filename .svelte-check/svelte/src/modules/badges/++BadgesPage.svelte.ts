///<reference types="svelte" />
;
import { listBadges, listMyBadges, redeemBadge } from "$lib/api/hub";
import { ApiError } from "$lib/api/client";
import type { Badge } from "$lib/api/types";
import { allowedHubHosts, getEvent } from "$lib/config/events";
import { t } from "$lib/core/i18n";
import { href } from "$lib/core/router.svelte";
import { currentToken, settings } from "$lib/core/settings.svelte";
import { extractRedeemToken } from "$lib/hub/redeem";
import { openHubPage } from "$lib/hub/web";
import Async from "$lib/ui/Async.svelte";
import Button from "$lib/ui/Button.svelte";
import PageHeader from "$lib/ui/PageHeader.svelte";
import SearchField from "$lib/ui/SearchField.svelte";
import BadgeTile from "./BadgeTile.svelte";
import QrScanner from "./QrScanner.svelte";
import { scannerAvailable } from "./scanner";
import Spinner from "$lib/ui/Spinner.svelte";

;type $$ComponentProps =  { params: string[] };function $$render() {

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  

  let { params }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();
  let tab = $derived(params[0] === "all" ? "all" : "mine");
  // #/badges/scan öffnet direkt den Scanner (z. B. von der Startseite)
  let query = $state("");
  let pasted = $state("");
  let message = $state<{ kind: "ok" | "error"; text: string } | null>(null);
  let busy = $state(false);
  let reloadKey = $state(0);
  let canScan = $state(false);
  scannerAvailable().then((v) => (canScan = v));

  const hasToken = $derived(!!currentToken());

  function filter(list: Badge[]): Badge[] {
    const q = query.trim().toLowerCase();
    return q ? list.filter((b) => (b.name + " " + (b.location ?? "")).toLowerCase().includes(q)) : list;
  }

  async function handleInput(raw: string) {
    message = null;
    const token = extractRedeemToken(raw, allowedHubHosts());
    if (!token) {
      message = { kind: "error", text: t({ de: "Das ist kein Badge-Code des Hubs.", en: "This is not a Hub badge code." }) };
      return;
    }
    if (!hasToken) {
      // Ohne API-Token: im Hub einlösen (dort ist man per Cookie angemeldet).
      openHubPage(`${getEvent(settings.eventId).hubBase}/me/redeem_badge/${encodeURIComponent(token)}/`);
      return;
    }
    busy = true;
    try {
      const awarded = await redeemBadge(token);
      message = awarded
        ? { kind: "ok", text: t({ de: "Badge eingesammelt! 🎉", en: "Badge collected! 🎉" }) }
        : { kind: "ok", text: t({ de: "Dieses Badge hast du schon.", en: "You already have this badge." }) };
      pasted = "";
      reloadKey++;
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      const text =
        status === 404
          ? t({ de: "Unbekannter Code.", en: "Unknown code." })
          : status === 412
            ? t({ de: "Code nicht (mehr) gültig.", en: "Code not valid (anymore)." })
            : status === 401 || status === 403
              ? t({ de: "Token ungültig oder ohne Scope „interact“.", en: "Token invalid or missing scope “interact”." })
              : e instanceof Error
                ? e.message
                : String(e);
      message = { kind: "error", text };
    } finally {
      busy = false;
    }
  }

  let scanning = $state(false);
  $effect(() => {
    if (params[0] === "scan" && canScan) {
      scanning = true;
      location.replace(href("badges"));
    }
  });
;
async () => {

 { const $$_redaeHegaP0C = __sveltets_2_ensureComponent(PageHeader); new $$_redaeHegaP0C({ target: __sveltets_2_any(), props: {  "title":t({ de: "Badges", en: "Badges" }),}});}

if(scanning){
   { const $$_rennacSrQ0C = __sveltets_2_ensureComponent(QrScanner); new $$_rennacSrQ0C({ target: __sveltets_2_any(), props: {     "onclose":() => (scanning = false),"onresult":(content) => {
      scanning = false;
      handleInput(content);
    },}});}
}

 { svelteHTML.createElement("div", { "class":`stack`,});
   { svelteHTML.createElement("section", { "class":`redeem stack`,});
    if(canScan){
       { const $$_nottuB2C = __sveltets_2_ensureComponent(Button); new $$_nottuB2C({ target: __sveltets_2_any(), props: {     children:() => { return __sveltets_2_any(0); },"icon":`qr-code-scan`,"onclick":() => ((message = null), (scanning = true)),"disabled":busy,}});t({ de: "QR-Code scannen", en: "Scan QR code" }); Button}
    }
     { svelteHTML.createElement("form", {     "class":`row redeem-form`,"onsubmit":(e) => {
        e.preventDefault();
        handleInput(pasted);
      },});
       { svelteHTML.createElement("input", {         "class":`grow input`,"bind:value":pasted,"placeholder":t({ de: "Badge-Link oder Code einfügen", en: "Paste badge link or code" }),"autocomplete":`off`,});/*Ωignore_startΩ*/() => pasted = __sveltets_2_any(null);/*Ωignore_endΩ*/}
       { const $$_nottuB3C = __sveltets_2_ensureComponent(Button); new $$_nottuB3C({ target: __sveltets_2_any(), props: {       children:() => { return __sveltets_2_any(0); },"type":`submit`,"variant":`ghost`,"icon":`check2`,"disabled":busy || !pasted.trim(),}});t({ de: "Einlösen", en: "Redeem" }); Button}
     }
    if(busy){ { const $$_rennipS2C = __sveltets_2_ensureComponent(Spinner); new $$_rennipS2C({ target: __sveltets_2_any(), props: {  "label":t({ de: "Wird eingelöst …", en: "Redeeming …" }),}});}}
    if(message){ { svelteHTML.createElement("p", {   "class":`msg ${message.kind}`,"role":`status`,});message.text; }}
    if(!hasToken){
       { svelteHTML.createElement("p", { "class":`small muted`,});
        t({
          de: "Ohne API-Token wird der Code im Hub eingelöst. Mit Token geht es direkt in der App –",
          en: "Without an API token, codes are redeemed in the Hub. With a token it works right in the app –",
        });
         { svelteHTML.createElement("a", { "href":href("settings"),});t({ de: "Token eintragen", en: "add token" }); }
       }
    }
   }

   { svelteHTML.createElement("nav", {   "class":`tabs`,"aria-label":`Badges`,});
     { svelteHTML.createElement("a", {  "href":href("badges"),});tab === "mine";t({ de: "Meine", en: "Mine" }); }
     { svelteHTML.createElement("a", {  "href":href("badges", "all"),});tab === "all";t({ de: "Alle", en: "All" }); }
   }

   { const $$_dleiFhcraeS1C = __sveltets_2_ensureComponent(SearchField); const $$_dleiFhcraeS1 = new $$_dleiFhcraeS1C({ target: __sveltets_2_any(), props: {     value:query,"placeholder":t({ de: "Badges suchen", en: "Search badges" }),}});/*Ωignore_startΩ*/() => query = __sveltets_2_any(null);/*Ωignore_endΩ*/$$_dleiFhcraeS1.$$bindings = 'value';}

  `${tab}-${reloadKey}-${settings.eventId}`; {
    if(tab === "mine" && !hasToken){
       { svelteHTML.createElement("p", { "class":`muted`,});
        t({ de: "Für deine Badges brauchst du einen API-Token.", en: "You need an API token to see your badges." });
       }
       { svelteHTML.createElement("div", {});
         { const $$_nottuB2C = __sveltets_2_ensureComponent(Button); new $$_nottuB2C({ target: __sveltets_2_any(), props: {       children:() => { return __sveltets_2_any(0); },"variant":`ghost`,"icon":`globe`,"onclick":() => openHubPage(`${getEvent(settings.eventId).hubBase}/${settings.lang}/me/manage_badges/`),}});
          t({ de: "Meine Badges im Hub", en: "My badges in the Hub" });
         Button}
       }
    }else{
       { const $$_cnysA1C = __sveltets_2_ensureComponent(Async); const $$_cnysA1 = new $$_cnysA1C({ target: __sveltets_2_any(), props: { "load":tab === "mine" ? listMyBadges : () => listBadges(),children:(list) => { async ()/*Ωignore_positionΩ*/ => {
          const shown = filter(list);
          if(shown.length === 0){
             { svelteHTML.createElement("p", { "class":`muted`,});t({ de: "Noch keine Badges.", en: "No badges yet." }); }
          }else{
             { svelteHTML.createElement("p", { "class":`muted small`,});shown.length; }
             { svelteHTML.createElement("div", { "class":`grid`,});
                 for(let b of __sveltets_2_ensureArray(shown)){b.id; { const $$_eliTegdaB1C = __sveltets_2_ensureComponent(BadgeTile); new $$_eliTegdaB1C({ target: __sveltets_2_any(), props: {    "badge":b,"owned":tab === "mine",}});}}
             }
          }
        };return __sveltets_2_any(0)},}});/*Ωignore_startΩ*/const {children} = $$_cnysA1.$$prop_def;/*Ωignore_endΩ*/
        
       Async}
    }
  }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const BadgesPage__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type BadgesPage__SvelteComponent_ = ReturnType<typeof BadgesPage__SvelteComponent_>;
/*Ωignore_endΩ*/export default BadgesPage__SvelteComponent_;