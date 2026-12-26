import { nativeModule } from "$lib/core/modules";
import RoomDetail from "./RoomDetail.svelte";

/** Ohne Menüeintrag: nur Ziel von Links (#/rooms/<id>). */
export default nativeModule({
  id: "rooms",
  title: { de: "Raum", en: "Room" },
  icon: "door-open",
  component: RoomDetail,
});
