/**
 * Mini-Wrapper um IndexedDB für Offline-Daten (Fahrplan, Favoriten).
 * IndexedDB bleibt in der Android-WebView und unter Linux im App-Datenordner erhalten.
 */
const DB_NAME = "hub-companion";
const DB_VERSION = 2;
export const STORES = ["schedules", "favorites", "cache"] as const;
type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const tx = d.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export const idbGet = <T>(store: StoreName, key: string) => run<T | undefined>(store, "readonly", (s) => s.get(key));
export const idbSet = (store: StoreName, key: string, value: unknown) => run(store, "readwrite", (s) => s.put(value, key));
export const idbDelete = (store: StoreName, key: string) => run(store, "readwrite", (s) => s.delete(key));

/**
 * Offline-Cache für API-Daten: liefert gespeicherte Daten sofort (falls vorhanden) und
 * lädt im Hintergrund nach, wenn sie älter als maxAgeMs sind. onUpdate bekommt neue Daten.
 */
export async function cachedResource<T>(
  key: string,
  maxAgeMs: number,
  load: () => Promise<T>,
  onUpdate?: (value: T) => void,
): Promise<T> {
  let hit: { at: number; value: T } | undefined;
  try {
    hit = await idbGet<{ at: number; value: T }>("cache", key);
  } catch {
    /* kein Speicher */
  }
  const refresh = async () => {
    const value = await load();
    const at = Date.now();
    // Frische Daten sind einfache Objekte und lassen sich direkt speichern. Nur falls doch
    // reaktive Proxys darin stecken (nicht klonbar), über JSON kopieren.
    await idbSet("cache", key, { at, value })
      .catch(() => idbSet("cache", key, { at, value: JSON.parse(JSON.stringify(value)) }))
      .catch(() => {});
    return value;
  };
  if (hit) {
    if (Date.now() - hit.at > maxAgeMs) {
      refresh()
        .then((v) => onUpdate?.(v))
        .catch(() => {});
    }
    return hit.value;
  }
  return refresh();
}

/**
 * Aufräumen: Einträge des Offline-Caches löschen, die lange nicht erneuert wurden
 * (z. B. Wiki-Seiten und Listen vergangener Veranstaltungen). Gibt die Anzahl zurück.
 */
export async function pruneCache(maxAgeMs: number, now = Date.now()): Promise<number> {
  const d = await db();
  return new Promise((resolve, reject) => {
    let removed = 0;
    const tx = d.transaction("cache", "readwrite");
    const req = tx.objectStore("cache").openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const at = (cursor.value as { at?: unknown } | null)?.at;
      if (typeof at !== "number" || now - at > maxAgeMs) {
        cursor.delete();
        removed++;
      }
      cursor.continue();
    };
    tx.oncomplete = () => resolve(removed);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
