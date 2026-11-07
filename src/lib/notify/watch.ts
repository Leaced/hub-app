/**
 * Vergleichsbasis für Änderungs-Benachrichtigungen ("letzter bekannter Stand").
 *
 * Android: in SharedPreferences über die Bridge aus MainActivity.kt – so nutzt der
 * Hintergrunddienst (ScheduleWatchWorker.kt) dieselbe Basis und es gibt keine
 * doppelten Meldungen. Sonst: IndexedDB.
 */
import { idbGet, idbSet } from "$lib/storage/idb";

export interface WatchState {
  eventId: string;
  scheduleUrls: string[];
  url?: string;
  etag?: string | null;
  version: string;
  /** Fingerabdrücke der Favoriten (guid → fingerprint) */
  fps: Record<string, string>;
  notifyFavoriteChanges: boolean;
  notifyScheduleChanges: boolean;
  lang: "de" | "en";
}

interface Bridge {
  getWatchState(): string;
  setWatchState(json: string): void;
}

function bridge(): Bridge | null {
  const b = (window as unknown as { HubCompanionSystem?: Partial<Bridge> }).HubCompanionSystem;
  return b && typeof b.getWatchState === "function" && typeof b.setWatchState === "function" ? (b as Bridge) : null;
}

export async function readWatch(): Promise<WatchState | null> {
  try {
    const b = bridge();
    if (b) {
      const raw = b.getWatchState();
      return raw ? (JSON.parse(raw) as WatchState) : null;
    }
    return (await idbGet<WatchState>("schedules", "__watch__")) ?? null;
  } catch {
    return null;
  }
}

export async function writeWatch(state: WatchState): Promise<void> {
  const plain = JSON.parse(JSON.stringify(state)) as WatchState;
  const b = bridge();
  if (b) b.setWatchState(JSON.stringify(plain));
  else await idbSet("schedules", "__watch__", plain).catch(() => {});
}
