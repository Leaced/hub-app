/**
 * Favoriten für Assemblies und Projekte (Hub-API, Scopes read/write_favorites).
 * Die Listen liefern `favorited` mit; Änderungen in der App werden hier gemerkt,
 * damit Liste und Detail sofort übereinstimmen.
 */
import { setHubFavoriteOf, type FavoriteKind } from "$lib/api/hub";
import { currentToken } from "$lib/core/settings.svelte";

const overrides = $state<Record<string, boolean>>({});

export function isFavorite(kind: FavoriteKind, id: string, fromApi: boolean | null | undefined): boolean {
  const k = `${kind}:${id}`;
  return k in overrides ? overrides[k] : !!fromApi;
}

export async function toggleHubFavorite(kind: FavoriteKind, id: string, current: boolean): Promise<void> {
  if (!currentToken()) return;
  const k = `${kind}:${id}`;
  overrides[k] = !current;
  try {
    await setHubFavoriteOf(kind, id, !current);
  } catch (e) {
    overrides[k] = current; // zurück
    throw e;
  }
}
