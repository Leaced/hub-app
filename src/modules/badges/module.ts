import { nativeModule } from "$lib/core/modules";
import BadgesPage from "./BadgesPage.svelte";

export default nativeModule({
  id: "badges",
  title: { de: "Meine Badges", en: "My Badges" },
  icon: "shield",
  section: "mycongress",
  order: 10,
  component: BadgesPage,
});
