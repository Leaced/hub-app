import { mount } from "svelte";
import "bootstrap-icons/font/bootstrap-icons.min.css";
import "$themes/index";
import { loadSettings } from "$lib/core/settings.svelte";
import { startAt } from "$lib/core/router.svelte";
import { initScroll } from "$lib/core/scroll";
import { registerModules } from "$lib/core/registry";
import { loadCachedRemoteConfig, refreshRemoteConfig } from "$lib/config/remote.svelte";
import { loadCustomEvents } from "$lib/config/custom.svelte";
import { collectNativeCrashes, installCrashHandlers, recordCrash } from "$lib/crash/reports.svelte";
import { modules } from "$modules/index";
import App from "./App.svelte";
import { initNotifications } from "$lib/notify/manager";
import { nativeAvailable, nativeCall } from "$lib/native/bridge";
import { pruneCache } from "$lib/storage/idb";

/** Offline-Cache: Einträge, die 60 Tage nicht erneuert wurden, fliegen raus */
const CACHE_KEEP_MS = 60 * 24 * 60 * 60 * 1000;

// Zuerst: Fehler ab hier landen in den Fehlerberichten (Einstellungen → Fehlerberichte)
installCrashHandlers();

async function start() {
  await Promise.all([loadSettings(), loadCachedRemoteConfig(), loadCustomEvents()]);
  // Im Hintergrund aktualisieren, Start nicht blockieren.
  void refreshRemoteConfig();
  registerModules(modules);

  // Über eine Benachrichtigung geöffnet → deren Seite (geprüft in MainActivity.kt)
  if (nativeAvailable()) {
    const target = await nativeCall<string>("takeRoute").catch(() => "");
    if (target) startAt(`#/${target}`);
  }
  let returned = false;
  // Rückkehr aus einer Hub-Seite: vorherige Route wiederherstellen.
  if (!location.hash) {
    let back: string | null = null;
    try {
      back = sessionStorage.getItem("hub-companion-return");
    } catch {
      /* egal */
    }
    startAt(back || "#/home");
    returned = !!back;
  }
  initScroll(returned);

  mount(App, { target: document.getElementById("app")! });
  // Berichte vom letzten Absturz (Rust/Android) abholen
  void collectNativeCrashes();
  // Fahrplan im Hintergrund aktuell halten, Erinnerungen/Änderungen melden
  initNotifications();
  // Etwas später, wenn die App steht: alten Offline-Cache aufräumen (z. B. vergangene Veranstaltungen)
  setTimeout(() => void pruneCache(CACHE_KEEP_MS).catch(() => {}), 15_000);
}

/** Start fehlgeschlagen: ohne Svelte eine schlichte Fehlermeldung zeigen. */
function showStartError(e: unknown): void {
  recordCrash("start", e);
  const root = document.getElementById("app");
  if (!root) return;
  const box = document.createElement("div");
  box.setAttribute("role", "alert");
  box.style.cssText = "padding:1.5rem;font-family:sans-serif;color:var(--c-text,#eee);background:var(--c-bg,#000);min-height:100vh";
  const h = document.createElement("h1");
  h.textContent = "Hub Companion konnte nicht starten / could not start";
  const pre = document.createElement("pre");
  pre.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere";
  pre.textContent = e instanceof Error ? `${e.name}: ${e.message}\n\n${e.stack ?? ""}` : String(e);
  const btn = document.createElement("button");
  btn.textContent = "Neu laden / Reload";
  btn.style.cssText = "min-height:2.75rem;padding:0 1rem;font-size:1rem";
  btn.onclick = () => location.reload();
  box.append(h, pre, btn);
  root.replaceChildren(box);
}

start().catch(showStartError);
