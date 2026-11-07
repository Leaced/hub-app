import { nativeModule } from "$lib/core/modules";
import MessagesPage from "./MessagesPage.svelte";

export default nativeModule({
  id: "messages",
  title: { de: "Nachrichten", en: "Messages" },
  icon: "envelope",
  // Ohne Menüeintrag: Nachrichten gibt es als Kachel oben im Seitenmenü
  order: 300,
  component: MessagesPage,
});
