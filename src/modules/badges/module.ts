import { nativeModule } from "$lib/core/modules";
import BadgesPage from "./BadgesPage.svelte";

export default nativeModule({
  id: "badges",
  title: { de: "Meine Badges", en: "My Badges" },
  icon: "shield",
  // Ohne Menüeintrag: „Badges“ (badges-all) führt auch zu den eigenen
  component: BadgesPage,
});
