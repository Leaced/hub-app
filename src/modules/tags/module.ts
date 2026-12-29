import { nativeModule } from "$lib/core/modules";
import TagPage from "./TagPage.svelte";

/** Ohne Menüeintrag: nur Ziel von Tags und Links (#/tags/<name>). */
export default nativeModule({
  id: "tags",
  title: { de: "Tag", en: "Tag" },
  icon: "tag",
  component: TagPage,
});
