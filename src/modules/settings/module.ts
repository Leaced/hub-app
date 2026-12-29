import { nativeModule } from "$lib/core/modules";
import SettingsPage from "./SettingsPage.svelte";

export default nativeModule({
  id: "settings",
  title: { de: "Einstellungen", en: "Settings" },
  icon: "gear",
  // Ohne Menüeintrag: Zahnrad oben in der Seitenleiste (Nav.svelte)
  component: SettingsPage,
});
