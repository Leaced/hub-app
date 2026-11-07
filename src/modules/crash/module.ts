import { nativeModule } from "$lib/core/modules";
import CrashPage from "./CrashPage.svelte";

// Ohne Menüeintrag – erreichbar über die Einstellungen und den Hinweis nach einem Fehler.
export default nativeModule({
  id: "crash",
  title: { de: "Fehlerberichte", en: "Error reports" },
  icon: "bug",
  component: CrashPage,
});
