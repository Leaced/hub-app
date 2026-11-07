import { mount } from "svelte";
import "bootstrap-icons/font/bootstrap-icons.min.css";
import "$themes/index";
import { loadSettings } from "$lib/core/settings.svelte";
import { registerModules } from "$lib/core/registry";
import { loadCachedRemoteConfig, refreshRemoteConfig } from "$lib/config/remote.svelte";
import { modules } from "$modules/index";
import App from "./App.svelte";
import { initNotifications } from "$lib/notify/manager";

async function start() {
  await Promise.all([loadSettings(), loadCachedRemoteConfig()]);
  // Im Hintergrund aktualisieren, Start nicht blockieren.
  void refreshRemoteConfig();
  registerModules(modules);

  // Rückkehr aus einer Hub-Seite: vorherige Route wiederherstellen.
  if (!location.hash) {
    let back: string | null = null;
    try {
      back = sessionStorage.getItem("hub-companion-return");
    } catch {
      /* egal */
    }
    location.hash = back || "#/home";
  }

  mount(App, { target: document.getElementById("app")! });
  // Fahrplan im Hintergrund aktuell halten, Erinnerungen/Änderungen melden
  initNotifications();
}

start();
