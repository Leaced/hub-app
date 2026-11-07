import { nativeModule } from "$lib/core/modules";
import HomePage from "./HomePage.svelte";

export default nativeModule({
  id: "home",
  title: { de: "Start", en: "Home" },
  icon: "house",
  order: 0,
  component: HomePage,
});
