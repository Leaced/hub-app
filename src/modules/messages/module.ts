import { nativeModule } from "$lib/core/modules";
import MessagesPage from "./MessagesPage.svelte";

export default nativeModule({
  id: "messages",
  title: { de: "Nachrichten", en: "Messages" },
  icon: "envelope",
  section: "mycongress",
  order: 300,
  component: MessagesPage,
});
