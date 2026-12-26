// Wird in jede Seite der Webansicht eingefügt (navigation.rs → init_script).
// Auf Hub-Seiten:
//  - Knopf „App“ zurück zur App, im Design der Hub-Seite (Bootstrap-Variablen des Hubs)
//  - System-Schriftgröße (Android) übernehmen
//  - Einrichtung: Token-Seite vorausfüllen und den neuen Token an die App übergeben
// __APP__ wird von Rust durch den Ursprung der App ersetzt (JSON-String).
(function () {
  var APP = __APP__;
  // location.origin ist bei eigenen Schemes (tauri://) teils "null", daher selbst zusammensetzen.
  if (location.protocol + "//" + location.host === APP || window.top !== window) return;

  // Hinweis: Das Skript läuft beim Seitenstart, wenn es <html> evtl. noch nicht gibt –
  // alles, was das Dokument braucht, passiert deshalb erst in start().
  // Sprache: die der App (bei der Einrichtung mitgegeben), sonst die der Seite
  var appLang = "";
  function tr(de, en) {
    var lang = appLang || (document.documentElement && document.documentElement.lang) || navigator.language || "";
    return lang.toLowerCase().indexOf("de") === 0 ? de : en;
  }

  // Android: System-Schriftgröße auch auf Hub-Seiten anwenden (Bridge aus MainActivity.kt).
  function applyFontScale() {
    try {
      var fs = window.HubCompanionSystem && window.HubCompanionSystem.fontScale();
      if (fs && Math.abs(fs - 1) > 0.01) document.documentElement.style.fontSize = Math.round(fs * 100) + "%";
    } catch (e) {}
  }

  // --- Knopf zurück zur App ---------------------------------------------------------------
  // Hängt direkt an <html> (nicht an <body>): Transformationen oder neu gerenderte Inhalte
  // der Seite können ihn so weder verschieben noch entfernen. Wird bei Bedarf neu eingefügt.
  var BASE =
    "all:initial;box-sizing:border-box;position:fixed;z-index:2147483647;" +
    "display:inline-flex;align-items:center;gap:.5rem;min-height:2.75rem;padding:0 1rem;cursor:pointer;" +
    "font:600 1rem/1 var(--bs-body-font-family,system-ui,sans-serif);text-decoration:none;" +
    "background:var(--bs-body-bg,#000);color:var(--bs-body-color,#fff);" +
    "border:2px solid var(--bs-primary,currentColor);border-radius:var(--bs-border-radius,.375rem);" +
    "box-shadow:0 .125rem .75rem rgba(0,0,0,.45);";

  function backButton() {
    var a = document.createElement("a");
    a.id = "hub-companion-back";
    a.href = APP + "/";
    a.setAttribute("aria-label", tr("Zurück zur App", "Back to the app"));
    a.style.cssText = BASE + "left:max(.75rem,env(safe-area-inset-left));bottom:calc(.75rem + env(safe-area-inset-bottom));";
    a.innerHTML =
      '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="currentColor" style="all:initial;color:inherit;font-size:inherit;display:block;width:1.1em;height:1.1em;fill:currentColor">' +
      '<path fill-rule="evenodd" d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8"/></svg>';
    var label = document.createElement("span");
    label.textContent = "App";
    label.style.cssText = "all:inherit;display:inline;padding:0;border:0;box-shadow:none;position:static;min-height:0";
    a.appendChild(label);
    a.addEventListener("focus", function () {
      a.style.outline = "3px solid var(--bs-body-color,#fff)";
      a.style.outlineOffset = "2px";
    });
    a.addEventListener("blur", function () {
      a.style.outline = "none";
    });
    return a;
  }

  function ensureBack() {
    if (!document.getElementById("hub-companion-back")) document.documentElement.appendChild(backButton());
  }

  // --- Einrichtung: Token anlegen und übernehmen ---------------------------------------
  var FLAG = "hub-companion-setup";
  var SCOPES = ["profile", "read_private", "interact", "read_favorites", "write_favorites", "messages"];
  // Kennzeichen von der App: #hub-companion-setup-<sprache>. Es gilt nur für die Anmeldung und
  // die Token-Seite (alles unter /accounts/) und höchstens 15 Minuten. Jede andere Hub-Seite
  // beendet die Einrichtung – sonst erschiene der Hinweis später auf ganz normalen Seiten.
  var SETUP_MAX_MS = 15 * 60 * 1000;
  var setup = false;
  try {
    var m0 = location.hash.match(/^#hub-companion-setup(?:-(de|en))?$/);
    if (m0) {
      sessionStorage.setItem(FLAG, JSON.stringify({ lang: m0[1] || "en", at: Date.now() }));
      history.replaceState(null, "", location.pathname + location.search);
    }
    var stored = JSON.parse(sessionStorage.getItem(FLAG) || "null");
    var fresh = stored && typeof stored.at === "number" && Date.now() - stored.at < SETUP_MAX_MS;
    if (fresh && location.pathname.indexOf("/accounts/") >= 0) {
      setup = true;
      appLang = stored.lang || "";
    } else if (stored) {
      sessionStorage.removeItem(FLAG);
    }
  } catch (e) {
    try {
      sessionStorage.removeItem(FLAG);
    } catch (e2) {}
  }

  function endSetup() {
    try {
      sessionStorage.removeItem(FLAG);
    } catch (e) {}
  }

  function banner(text, withCancel) {
    var old = document.getElementById("hub-companion-setup");
    if (old) old.remove();
    var box = document.createElement("div");
    box.id = "hub-companion-setup";
    box.setAttribute("role", "status");
    box.style.cssText =
      BASE +
      "left:max(.75rem,env(safe-area-inset-left));right:max(.75rem,env(safe-area-inset-right));" +
      "bottom:calc(4.25rem + env(safe-area-inset-bottom));padding:.75rem 1rem;flex-wrap:wrap;line-height:1.4;font-weight:400;cursor:default;" +
      // Der Hinweis darf nichts verdecken, das man antippen muss: Klicks gehen durch ihn hindurch
      "pointer-events:none";
    var p = document.createElement("span");
    p.textContent = text;
    p.style.cssText = "all:inherit;display:block;flex:1 1 12rem;padding:0;border:0;box-shadow:none;position:static;min-height:0;cursor:default";
    box.appendChild(p);
    if (withCancel) {
      var c = document.createElement("a");
      c.href = APP + "/#/login";
      c.textContent = tr("Abbrechen", "Cancel");
      c.style.cssText = "all:inherit;display:inline-flex;align-items:center;min-height:2.75rem;padding:0 .5rem;border:0;box-shadow:none;position:static;text-decoration:underline;cursor:pointer;pointer-events:auto";
      c.addEventListener("click", endSetup);
      box.appendChild(c);
    }
    document.documentElement.appendChild(box);
    // Platz am Seitenende, damit sich alles über den Hinweis hinaus scrollen lässt
    if (document.body) document.body.style.paddingBottom = "16rem";
  }

  function onTokenPage() {
    return /\/accounts\/api_tokens\/?$/.test(location.pathname);
  }

  var handedOver = false;
  function handOver() {
    if (handedOver) return true;
    var m = ((document.body && document.body.innerText) || "").match(/c3hub_[A-Za-z0-9]{20,}/);
    if (!m) return false;
    handedOver = true;
    endSetup();
    location.replace(APP + "/#/login/token/" + m[0]);
    return true;
  }

  function runSetup() {
    if (!setup) return;
    if (!onTokenPage()) {
      // z. B. Anmeldeseite: der Hub leitet danach zur Token-Seite zurück (?next=)
      banner(tr("Melde dich im Hub an. Danach geht es automatisch weiter.", "Log in to the Hub. It continues automatically afterwards."), true);
      return;
    }
    // Nach „Erstellen“ zeigt der Hub den neuen Token einmalig an → an die App übergeben.
    // Die Meldung kann etwas später erscheinen, deshalb mehrfach nachsehen.
    if (handOver()) return;
    [300, 1000, 2500].forEach(function (ms) {
      setTimeout(handOver, ms);
    });
    var form = document.querySelector('form[action$="create"]');
    if (!form) return;
    var name = form.querySelector('input[name="name"]');
    if (name && !name.value) name.value = "Hub Companion App";
    var boxes = form.querySelectorAll('input[name="scopes"]');
    for (var i = 0; i < boxes.length; i++) boxes[i].checked = SCOPES.indexOf(boxes[i].value) >= 0;
    var submit = form.querySelector('button[type="submit"],input[type="submit"]') || form.querySelector("button");
    banner(
      tr(
        "Alles ist ausgefüllt. Tippe auf den markierten Knopf, um den Schlüssel zu erstellen – die App übernimmt ihn dann von selbst.",
        "Everything is filled in. Tap the highlighted button to create the key – the app then takes it over by itself.",
      ),
      true,
    );
    if (submit) {
      submit.style.outline = "4px solid var(--bs-primary,#fff)";
      submit.style.outlineOffset = "4px";
      // Erst nach dem Hinweis (der Platz am Seitenende schafft): Knopf ins obere Drittel holen,
      // weit weg vom Hinweis unten
      var top = submit.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
      window.scrollTo(0, Math.max(0, top));
    }
  }

  // Anmeldeseite: „Angemeldet bleiben“ vorauswählen (sichtbar, abwählbar). Sonst gilt die
  // Sitzung nur bis zum Ende der App und Seiten wie „Letzte Änderungen“ fragen jedes Mal neu.
  function rememberLogin() {
    if (!/\/accounts\/login\/?$/.test(location.pathname)) return;
    var box = document.querySelector('input[type="checkbox"][name="remember"]');
    if (box) box.checked = true;
  }

  function start() {
    applyFontScale();
    ensureBack();
    rememberLogin();
    runSetup();
    // Falls die Seite den Knopf entfernt (neu gerenderte Inhalte), wieder einfügen
    try {
      new MutationObserver(ensureBack).observe(document.documentElement, { childList: true });
    } catch (e) {}
    window.addEventListener("scroll", ensureBack, { passive: true });
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
