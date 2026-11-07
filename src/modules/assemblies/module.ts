import { nativeModule } from "$lib/core/modules";
import AssembliesPage from "./AssembliesPage.svelte";

export default nativeModule({
  id: "assemblies",
  title: { de: "Assemblies", en: "Assemblies" },
  icon: "people",
  nav: "main",
  order: 20,
  component: AssembliesPage,
});
