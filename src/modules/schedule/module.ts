import { nativeModule } from "$lib/core/modules";
import SchedulePage from "./SchedulePage.svelte";

export default nativeModule({
  id: "schedule",
  title: { de: "Fahrplan", en: "Schedule" },
  icon: "calendar-week",
  section: "conference",
  order: 20,
  component: SchedulePage,
});
