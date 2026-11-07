import { nativeModule } from "$lib/core/modules";
import SchedulePage from "./SchedulePage.svelte";

export default nativeModule({
  id: "schedule",
  title: { de: "Fahrplan", en: "Schedule" },
  icon: "calendar-week",
  section: "congress",
  order: 10,
  component: SchedulePage,
});
