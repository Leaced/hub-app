import { nativeModule } from "$lib/core/modules";
import SettingsPage from "./SettingsPage.svelte";

export default nativeModule({
  id: "settings",
  title: { de: "Einstellungen", en: "Settings" },
  icon: "gear",
  section: "mycongress",
  order: 1000,
  component: SettingsPage,
});
