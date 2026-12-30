export type FilterOption = { value: string; label: string; keywords?: string };

export function masterOptions<T extends { id: number | string; name: string }>(
  rows: readonly T[] | undefined,
  keywords?: (row: T) => string | null | undefined,
): FilterOption[] {
  return (rows ?? []).map((row) => ({
    value: String(row.id),
    label: row.name,
    keywords: keywords?.(row) ?? undefined,
  }));
}

export function codeOptions(rows: readonly { code: string; label: string }[] | undefined): FilterOption[] {
  return (rows ?? []).map((row) => ({ value: row.code, label: row.label }));
}

export function labelOptions(labels: Record<string, string>): FilterOption[] {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}

export function nameIndex<T extends { id: number | string; name: string }>(rows: readonly T[] | undefined) {
  return new Map((rows ?? []).map((row) => [String(row.id), row.name]));
}

export const DATE_RANGE_FILTERS = [
  { key: "dateFrom", label: "Desde", type: "date" as const },
  { key: "dateTo", label: "Hasta", type: "date" as const },
];
