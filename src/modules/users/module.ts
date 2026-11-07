import { nativeModule } from "$lib/core/modules";
import UserPage from "./UserPage.svelte";

// Ohne Menüeintrag – erreichbar über Nachrichten, Personen usw. (#/users/<benutzername>)
export default nativeModule({
  id: "users",
  title: { de: "Profil", en: "Profile" },
  icon: "person",
  component: UserPage,
});
