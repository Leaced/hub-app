import { nativeModule } from "$lib/core/modules";
import ProfilePage from "./ProfilePage.svelte";

// Ohne Menüeintrag – erreichbar über die Kachel „Konto“ (wie im Hub-Kontomenü).
export default nativeModule({
  id: "profile",
  title: { de: "Profil", en: "Profile" },
  icon: "person-circle",
  component: ProfilePage,
});
