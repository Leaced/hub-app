import { nativeModule } from "$lib/core/modules";
import RoomsPage from "./RoomsPage.svelte";

export default nativeModule({
  id: "rooms",
  title: { de: "Räume", en: "Rooms" },
  icon: "door-open",
  section: "conference",
  order: 350,
  component: RoomsPage,
});
