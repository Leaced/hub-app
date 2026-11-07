import { nativeModule } from "$lib/core/modules";
import SettingsPage from "./SettingsPage.svelte";

export default nativeModule({
  id: "settings",
  title: { de: "Einstellungen", en: "Settings" },
  icon: "gear",
  section: "personal",
  order: 100,
  component: SettingsPage,
});
