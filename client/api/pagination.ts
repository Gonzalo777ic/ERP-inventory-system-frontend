import type { AxiosInstance } from "axios";
import type { PageFetcher, PageResponse } from "@/types/pagination";

export function mapPage<A, B>(page: PageResponse<A>, map: (row: A) => B): PageResponse<B> {
  return { ...page, content: page.content.map(map) };
}

/** Crea un fetcher paginado para un endpoint que responde PageResponse. */
export function pageFetcher<T>(client: AxiosInstance, url: string | (() => string)): PageFetcher<T> {
  return async (query) => (await client.get<PageResponse<T>>(typeof url === "function" ? url() : url, { params: query })).data;
}
