import { nativeModule } from "$lib/core/modules";
import ImportPage from "./ImportPage.svelte";

/** Ohne Menüeintrag: aus den Einstellungen oder über „Teilen“ aus einer anderen App (Android). */
export default nativeModule({
  id: "import",
  title: { de: "Favoriten importieren", en: "Import favourites" },
  icon: "box-arrow-in-down",
  component: ImportPage,
});
