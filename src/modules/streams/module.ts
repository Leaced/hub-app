import { nativeModule } from "$lib/core/modules";
import StreamsPage from "./StreamsPage.svelte";

// Wie „Streams“ im Hub-Menü (create_conference.py), aber nativ: Livestreams und Aufzeichnungen
export default nativeModule({
  id: "streams",
  title: { de: "Streams", en: "Streams" },
  icon: "camera-reels",
  section: "conference",
  order: 50,
  component: StreamsPage,
});
