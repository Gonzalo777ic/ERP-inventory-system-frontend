import type { ReactNode } from "react";
import type { PageFetcher, SortParam } from "@/types/pagination";

export type CellValue = string | number | boolean | null | undefined;

export interface DataTableColumn<T> {
  id: string;
  header: string;
  /** Valor plano usado para ordenar, buscar y exportar. */
  value: (row: T) => CellValue;
  cell?: (row: T) => ReactNode;
  sortable?: boolean;
  /** Campo de orden del servidor si difiere de `id`. */
  sortField?: string;
  align?: "left" | "right" | "center";
  /** Las columnas no ocultables siempre se muestran. */
  hideable?: boolean;
  defaultHidden?: boolean;
  exportable?: boolean;
  className?: string;
}

export interface DataTableFilter<T> {
  /** Nombre del parámetro en la URL y en la consulta al servidor. */
  key: string;
  label: string;
  type?: "select" | "text" | "date";
  options?: { value: string; label: string; keywords?: string }[];
  /** Filtros que se vacían cuando este cambia. */
  resets?: string[];
  /** Predicado en modo cliente. */
  matches?: (row: T, value: string) => boolean;
}

interface DataTableBase<T> {
  /** Identificador estable para persistir las columnas elegidas. */
  id: string;
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string | number;
  filters?: DataTableFilter<T>[];
  searchPlaceholder?: string;
  searchable?: boolean;
  defaultSort?: SortParam;
  defaultPageSize?: number;
  pageSizes?: number[];
  /** Prefijo de los parámetros de URL cuando hay varias tablas en una página. */
  paramPrefix?: string;
  exportFileName?: string;
  emptyText?: string;
  actions?: ReactNode;
  rowActions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
}

export type ClientDataTableProps<T> = DataTableBase<T> & {
  mode?: "client";
  data: T[];
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
};

export type ServerDataTableProps<T> = DataTableBase<T> & {
  mode: "server";
  queryKey: readonly unknown[];
  fetchPage: PageFetcher<T>;
  enabled?: boolean;
};

export type DataTableProps<T> = ClientDataTableProps<T> | ServerDataTableProps<T>;
