import { nativeModule } from "$lib/core/modules";
import ExchangesPage from "./ExchangesPage.svelte";

// Nativ lesbar wie das Wiki; Anlegen und Bearbeiten erst, wenn es eine API gibt
export default nativeModule({
  id: "exchanges",
  title: { de: "Tauschbörsen", en: "Exchanges" },
  icon: "shop",
  section: "conference",
  order: 113,
  component: ExchangesPage,
});
