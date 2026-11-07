/**
 * Endpunkte der Hub-API v2, die die App nutzt.
 * Neue Endpunkte einfach hier ergänzen.
 */
import { apiV2 } from "./client";
import type { Assembly, Badge, DataWrapper, Paginated, Project } from "./types";

export interface ListQuery {
  page?: number;
  pageSize?: number;
  sortBy?: "id" | "name" | "created";
  sortOrder?: "asc" | "desc";
}

/** Holt alle Seiten einer paginierten Liste (mit Obergrenze). */
export async function fetchAll<T>(
  path: string,
  query: Record<string, string | number | undefined> = {},
  maxPages = 40,
): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const res = await apiV2<Paginated<T>>(path, { query: { pageSize: 100, ...query, page } });
    out.push(...res.data);
    const { page_size, total } = res.pagination;
    if (page * page_size >= total || res.data.length === 0) break;
  }
  return out;
}

// --- Assemblies ---------------------------------------------------------------

export const listAssemblies = () => fetchAll<Assembly>("/assemblies/", { sortBy: "name", sortOrder: "asc" });

export const getAssembly = async (id: string) => (await apiV2<DataWrapper<Assembly>>(`/assemblies/${id}/`)).data;

// --- Projekte -----------------------------------------------------------------

export const listProjects = () => fetchAll<Project>("/projects/", { sortBy: "name", sortOrder: "asc" });

// --- Badges -------------------------------------------------------------------

export const listBadges = (assemblyId?: string) =>
  fetchAll<Badge>("/badges/", { sortBy: "name", sortOrder: "asc", assemblyID: assemblyId });

/** Badges, die dem angemeldeten Benutzer verliehen wurden. Braucht Token mit read_private. */
export const listMyBadges = () => fetchAll<Badge>("/badges/", { awarded: "true", sortBy: "name", sortOrder: "asc" });

/** Löst ein Badge ein. Braucht Token mit Scope "interact". Gibt zurück, ob es neu verliehen wurde. */
export async function redeemBadge(token: string): Promise<boolean> {
  const res = await apiV2<DataWrapper<{ awarded: boolean }>>("/badges/redeem/", {
    method: "POST",
    body: { token },
  });
  return res.data.awarded;
}

// --- Auth ---------------------------------------------------------------------

export interface Me {
  user: { username?: string | null; display_name?: string | null };
  token?: { scopes?: string[]; name?: string } | null;
}

export const getMe = async () => (await apiV2<DataWrapper<Me>>("/auth/me/")).data;
