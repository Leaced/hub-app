import { nativeModule } from "$lib/core/modules";
import LoginPage from "./LoginPage.svelte";

// Einziger Menüeintrag ohne Token (App.svelte blendet ihn mit Token aus).
export default nativeModule({
  id: "login",
  title: { de: "Anmelden", en: "Log in" },
  icon: "box-arrow-in-right",
  section: "conference",
  order: 1,
  component: LoginPage,
});
