import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { QueryErrorState } from "@/components/QueryErrorState";

const BYTES_PER_UNIT = 1024;
const SIZE_UNITS = ["B", "KB", "MB", "GB"];
const SIZE_FORMAT = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 1 });

export function formatFileSize(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= BYTES_PER_UNIT && unit < SIZE_UNITS.length - 1) {
    value /= BYTES_PER_UNIT;
    unit += 1;
  }
  return `${SIZE_FORMAT.format(value)} ${SIZE_UNITS[unit]}`;
}

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function CollaborationList<T>({
  query,
  loadingLabel,
  errorLabel,
  emptyLabel,
  children,
}: {
  query: UseQueryResult<T[]>;
  loadingLabel: string;
  errorLabel: string;
  emptyLabel: string;
  children: (rows: T[]) => ReactNode;
}) {
  if (query.isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground" role="status">
        <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden /> {loadingLabel}
      </div>
    );
  }
  if (query.isError) {
    return (
      <QueryErrorState
        title={errorLabel}
        error={query.error}
        retrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    );
  }
  const rows = query.data ?? [];
  if (rows.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">{emptyLabel}</p>;
  return <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border">{children(rows)}</ul>;
}
