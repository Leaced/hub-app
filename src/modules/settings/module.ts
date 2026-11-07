import { nativeModule } from "$lib/core/modules";
import SettingsPage from "./SettingsPage.svelte";

export default nativeModule({
  id: "settings",
  title: { de: "Einstellungen", en: "Settings" },
  icon: "gear",
  nav: "more",
  order: 1000,
  component: SettingsPage,
});
