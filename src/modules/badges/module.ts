import { nativeModule } from "$lib/core/modules";
import BadgesPage from "./BadgesPage.svelte";

export default nativeModule({
  id: "badges",
  title: { de: "Badges", en: "Badges" },
  icon: "award",
  nav: "main",
  order: 30,
  component: BadgesPage,
});
