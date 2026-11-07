import { nativeModule } from "$lib/core/modules";
import EventsPage from "./EventsPage.svelte";

// Ohne Menüeintrag – erreichbar über die Kachel „Veranstaltung“, Anmeldung und Einstellungen.
export default nativeModule({
  id: "events",
  title: { de: "Veranstaltungen", en: "Events" },
  icon: "grid-3x3-gap",
  component: EventsPage,
});
