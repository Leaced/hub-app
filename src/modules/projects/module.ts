import { nativeModule } from "$lib/core/modules";
import ProjectsPage from "./ProjectsPage.svelte";

export default nativeModule({
  id: "projects",
  title: { de: "Projekte", en: "Projects" },
  icon: "lightbulb",
  section: "conference",
  order: 300,
  component: ProjectsPage,
});
