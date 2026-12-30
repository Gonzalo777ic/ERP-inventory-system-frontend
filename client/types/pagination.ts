/** Respuesta paginada común de los servicios. `page` empieza en 0. */
export type PageResponse<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type SortDirection = "asc" | "desc";
export type SortParam = `${string},${SortDirection}`;

export type PageQuery = {
  page: number;
  size: number;
  sort?: SortParam;
  q?: string;
} & Record<string, string | number | undefined>;

export type PageFetcher<T> = (query: PageQuery) => Promise<PageResponse<T>>;
