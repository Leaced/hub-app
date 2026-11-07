/**
 * Typen der Hub-API v2 (abgeleitet aus src/apiv2/schemas im Hub-Code).
 * Nur die Felder, die die App nutzt – die API liefert mehr.
 */

export interface Translated {
  preferred: string;
  de: string;
  en: string;
}

export interface Image {
  url: string;
  width?: number | null;
  height?: number | null;
}

export interface Paginated<T> {
  data: T[];
  pagination: { page: number; page_size: number; total: number };
}

export interface DataWrapper<T> {
  data: T;
}

export interface Link {
  url: string;
  title?: string;
  type?: string;
}

export interface Assembly {
  id: string;
  slug: string;
  name: string;
  state?: string;
  is_official?: boolean;
  assembly_location?: string | null;
  public_contact?: string | null;
  description?: Translated | null;
  tags?: string[];
  links?: Link[];
  assembly_link?: string | null;
  parent_id?: string | null;
  banner_image?: Image | null;
  favorited?: boolean | null;
}

export interface BadgeCategory {
  name: string;
  slug: string;
  symbol?: string | null;
}

export interface Badge {
  id: string;
  name: string;
  /** Name eines Bootstrap-Icons. */
  symbol?: string | null;
  location?: string | null;
  state?: string;
  assembly_id: string;
  category?: BadgeCategory | null;
  description?: Translated | null;
  image?: Image | null;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  location?: string | null;
  assembly_id?: string | null;
  description?: Translated | null;
  tags?: string[];
  links?: Link[];
  banner_image?: Image | null;
}

export interface ApiErrorItem {
  status?: string;
  code?: string;
  title?: string;
  detail?: string;
}
