import type { PageFetcher, PageQuery, PageResponse } from "@/types/pagination";
import type { CellValue, DataTableColumn, DataTableFilter } from "./types";

const LOCALE = "es-PE";
const CSV_BOM = "\uFEFF";
const FORMULA_START = /^[=+\-@\t\r]/;
const EXPORT_PAGE_SIZE = 100;

export const sortKeyOf = <T>(column: DataTableColumn<T>) => column.sortField ?? column.id;

function compare(a: CellValue, b: CellValue): number {
  if (a == null || a === "") return b == null || b === "" ? 0 : 1;
  if (b == null || b === "") return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), LOCALE, { numeric: true, sensitivity: "base" });
}

export function filterAndSort<T>(
  rows: T[],
  query: PageQuery,
  columns: DataTableColumn<T>[],
  filters: DataTableFilter<T>[],
): T[] {
  const q = query.q?.toLocaleLowerCase(LOCALE);
  const result = rows.filter((row) => {
    if (q && !columns.some((column) => String(column.value(row) ?? "").toLocaleLowerCase(LOCALE).includes(q))) {
      return false;
    }
    return filters.every((filter) => {
      const value = query[filter.key];
      return value == null || value === "" || !filter.matches || filter.matches(row, String(value));
    });
  });
  const [field, direction] = query.sort?.split(",") ?? [];
  const column = columns.find((item) => sortKeyOf(item) === field);
  if (!column) return result;
  const sign = direction === "desc" ? -1 : 1;
  return [...result].sort((a, b) => sign * compare(column.value(a), column.value(b)));
}

export function paginate<T>(rows: T[], page: number, size: number): PageResponse<T> {
  const totalPages = Math.ceil(rows.length / size);
  const current = Math.min(page, Math.max(totalPages - 1, 0));
  return {
    content: rows.slice(current * size, (current + 1) * size),
    page: current,
    size,
    totalElements: rows.length,
    totalPages,
  };
}

export async function fetchAllPages<T>(fetchPage: PageFetcher<T>, query: PageQuery): Promise<T[]> {
  const rows: T[] = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages) {
    const response = await fetchPage({ ...query, page, size: EXPORT_PAGE_SIZE });
    rows.push(...response.content);
    totalPages = response.totalPages;
    if (response.content.length === 0) break;
    page += 1;
  }
  return rows;
}

function csvCell(value: CellValue): string {
  if (value == null) return "";
  let text = String(value);
  if (typeof value === "string" && FORMULA_START.test(text)) text = `'${text}`;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv<T>(rows: T[], columns: DataTableColumn<T>[]): string {
  const exported = columns.filter((column) => column.exportable !== false);
  const lines = [exported.map((column) => csvCell(column.header)).join(",")];
  for (const row of rows) lines.push(exported.map((column) => csvCell(column.value(row))).join(","));
  return lines.join("\r\n");
}

export function downloadCsv(fileName: string, csv: string) {
  const url = URL.createObjectURL(new Blob([CSV_BOM + csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName.endsWith(".csv") ? fileName : `${fileName}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
