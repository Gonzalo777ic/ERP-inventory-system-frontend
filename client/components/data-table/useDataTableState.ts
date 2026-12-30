import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { PageQuery, SortDirection, SortParam } from "@/types/pagination";
import type { DataTableColumn } from "./types";

export const DEFAULT_PAGE_SIZE = 20;
export const DEFAULT_PAGE_SIZES = [10, 20, 50, 100];
const COLUMNS_STORAGE_PREFIX = "valeerp.dataTable.columns.";

function parseSort(raw: string | null): SortParam | undefined {
  if (!raw) return undefined;
  const [field, direction] = raw.split(",");
  return field && (direction === "asc" || direction === "desc") ? `${field},${direction}` : undefined;
}

export function useDataTableState({
  filterKeys,
  defaultSort,
  defaultPageSize = DEFAULT_PAGE_SIZE,
  pageSizes = DEFAULT_PAGE_SIZES,
  paramPrefix = "",
}: {
  filterKeys: string[];
  defaultSort?: SortParam;
  defaultPageSize?: number;
  pageSizes?: number[];
  paramPrefix?: string;
}) {
  const [params, setParams] = useSearchParams();
  const name = useCallback((key: string) => `${paramPrefix}${key}`, [paramPrefix]);
  const keysSignature = filterKeys.join("|");

  const query = useMemo<PageQuery>(() => {
    const page = Number(params.get(name("page")) ?? 0);
    const size = Number(params.get(name("size")) ?? defaultPageSize);
    const result: PageQuery = {
      page: Number.isInteger(page) && page > 0 ? page : 0,
      size: pageSizes.includes(size) ? size : defaultPageSize,
    };
    const sort = parseSort(params.get(name("sort"))) ?? defaultSort;
    if (sort) result.sort = sort;
    const q = params.get(name("q"))?.trim();
    if (q) result.q = q;
    for (const key of keysSignature ? keysSignature.split("|") : []) {
      const value = params.get(name(key));
      if (value) result[key] = value;
    }
    return result;
  }, [params, name, defaultPageSize, pageSizes, defaultSort, keysSignature]);

  const update = useCallback(
    (changes: Record<string, string | number | null | undefined>) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (!("page" in changes)) next.delete(name("page"));
          for (const [key, value] of Object.entries(changes)) {
            if (value == null || value === "" || (key === "page" && value === 0)) next.delete(name(key));
            else next.set(name(key), String(value));
          }
          return next;
        },
        { replace: true },
      );
    },
    [name, setParams],
  );

  const [sortField, sortDirection] = (query.sort?.split(",") ?? []) as [string?, SortDirection?];

  return {
    query,
    sortField,
    sortDirection,
    setPage: (page: number) => update({ page }),
    setSize: (size: number) => update({ size: size === defaultPageSize ? null : size }),
    setSearch: (q: string) => update({ q: q.trim() }),
    setFilter: (key: string, value: string, resets: string[] = []) =>
      update({ ...Object.fromEntries(resets.map((other) => [other, null])), [key]: value }),
    toggleSort: (field: string) =>
      update({ sort: `${field},${sortField === field && sortDirection === "asc" ? "desc" : "asc"}` }),
    clearFilters: () => update(Object.fromEntries(["q", ...filterKeys].map((key) => [key, null]))),
  };
}

function readHidden(id: string): string[] | null {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(COLUMNS_STORAGE_PREFIX + id) ?? "null");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : null;
  } catch {
    return null;
  }
}

export function useColumnVisibility<T>(id: string, columns: DataTableColumn<T>[]) {
  const [hidden, setHidden] = useState<string[]>(
    () => readHidden(id) ?? columns.filter((column) => column.defaultHidden).map((column) => column.id),
  );
  const visible = columns.filter((column) => column.hideable === false || !hidden.includes(column.id));

  const toggle = (columnId: string) => {
    const next = hidden.includes(columnId) ? hidden.filter((item) => item !== columnId) : [...hidden, columnId];
    setHidden(next);
    try {
      window.localStorage.setItem(COLUMNS_STORAGE_PREFIX + id, JSON.stringify(next));
    } catch {
      /* La selección queda solo en memoria. */
    }
  };

  return { visible, isVisible: (columnId: string) => !hidden.includes(columnId), toggle };
}
