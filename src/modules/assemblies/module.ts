import { nativeModule } from "$lib/core/modules";
import AssembliesPage from "./AssembliesPage.svelte";

export default nativeModule({
  id: "assemblies",
  title: { de: "Assemblies", en: "Assemblies" },
  icon: "people",
  section: "congress",
  order: 20,
  component: AssembliesPage,
});
