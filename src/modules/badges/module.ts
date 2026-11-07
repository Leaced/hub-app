import { nativeModule } from "$lib/core/modules";
import BadgesPage from "./BadgesPage.svelte";

export default nativeModule({
  id: "badges",
  title: { de: "Badges", en: "Badges" },
  icon: "award",
  section: "personal",
  order: 10,
  component: BadgesPage,
});
