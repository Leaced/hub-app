import { nativeModule } from "$lib/core/modules";
import AssembliesPage from "./AssembliesPage.svelte";

export default nativeModule({
  id: "assemblies",
  title: { de: "Assemblies", en: "Assemblies" },
  icon: "person-arms-up",
  section: "conference",
  order: 120,
  component: AssembliesPage,
});
