import type { PageResponse } from "@/types/pagination";
import { httpStore } from "../httpStore";

/** PageResponse del servicio comercial. */
export type CommercialPage<T> = PageResponse<T>;

export type CommercialCatalogItem = {
  key: string;
  label: string;
};

const FETCH_PAGE_SIZE = 100;
const STABLE_SORT = "id,asc";

/** Recorre todas las páginas de un listado paginado; cualquier fallo se propaga. */
export async function fetchAllCommercialPages<T>(
  url: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T[]> {
  const items: T[] = [];
  let page = 0;
  let totalPages: number;
  do {
    const { data } = await httpStore.get<CommercialPage<T>>(url, {
      params: { ...params, page, size: FETCH_PAGE_SIZE, sort: STABLE_SORT },
    });
    items.push(...data.content);
    totalPages = data.totalPages;
    page += 1;
  } while (page < totalPages);
  return items;
}

export { readApiError as readCommercialError } from "@/lib/apiError";
