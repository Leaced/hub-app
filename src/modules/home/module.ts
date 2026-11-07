import { nativeModule } from "$lib/core/modules";
import HomePage from "./HomePage.svelte";

export default nativeModule({
  id: "home",
  title: { de: "Willkommen", en: "Welcome" },
  icon: "rocket-takeoff",
  section: "conference",
  order: 10,
  component: HomePage,
});
