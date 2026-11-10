import { nativeModule } from "$lib/core/modules";
import WikiPage from "./WikiPage.svelte";

// Wie „Wiki“ im Hub-Menü (create_conference.py: wiki://start), aber nativ lesbar
export default nativeModule({
  id: "wiki",
  title: { de: "Wiki", en: "Wiki" },
  icon: "book",
  section: "conference",
  order: 110,
  component: WikiPage,
});
