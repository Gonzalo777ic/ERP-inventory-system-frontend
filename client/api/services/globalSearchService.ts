import { serviceGet, type ServiceSource } from "../serviceClient";

export const SEARCH_DEBOUNCE_MS = 300;
export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_LIMIT = 20;
export const SEARCH_STALE_MS = 30_000;

export type SearchResult = {
  type: string;
  id: number;
  title: string;
  subtitle: string | null;
  link: string | null;
};

export const globalSearchKeys = {
  results: (source: ServiceSource, q: string) => ["global-search", source, q] as const,
};

export const GlobalSearchService = {
  search: (source: ServiceSource, q: string, signal?: AbortSignal): Promise<SearchResult[]> =>
    serviceGet<SearchResult[]>(source, "/search", { params: { q, limit: SEARCH_LIMIT }, signal }),
};
