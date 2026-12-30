import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ArrowUpDown, Loader2 } from "lucide-react";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import type { PageResponse } from "@/types/pagination";
import { DataTablePagination } from "./DataTablePagination";
import { DataTableToolbar } from "./DataTableToolbar";
import { downloadCsv, fetchAllPages, filterAndSort, paginate, sortKeyOf, toCsv } from "./tableData";
import type { ClientDataTableProps, DataTableColumn, DataTableFilter, DataTableProps } from "./types";
import { DEFAULT_PAGE_SIZE, DEFAULT_PAGE_SIZES, useColumnVisibility, useDataTableState } from "./useDataTableState";

const NO_FILTERS: never[] = [];
const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

function cellClass<T>(column: DataTableColumn<T>) {
  return cn(ALIGN[column.align ?? "left"], column.className);
}

export function DataTable<T>(props: DataTableProps<T>) {
  const {
    id,
    columns,
    rowKey,
    filters = NO_FILTERS as DataTableFilter<T>[],
    searchPlaceholder = "Buscar…",
    searchable = true,
    defaultSort,
    defaultPageSize = DEFAULT_PAGE_SIZE,
    pageSizes = DEFAULT_PAGE_SIZES,
    paramPrefix,
    exportFileName = id,
    emptyText = "No hay registros para mostrar.",
    actions,
    rowActions,
    onRowClick,
  } = props;
  const server = props.mode === "server" ? props : null;
  const client = server ? null : (props as ClientDataTableProps<T>);

  const state = useDataTableState({
    filterKeys: filters.map((filter) => filter.key),
    defaultSort,
    defaultPageSize,
    pageSizes,
    paramPrefix,
  });
  const allowedSort = columns.some((column) => column.sortable && sortKeyOf(column) === state.sortField);
  const query = useMemo(() => {
    if (!state.query.sort || allowedSort) return state.query;
    const next = { ...state.query };
    if (defaultSort) next.sort = defaultSort;
    else delete next.sort;
    return next;
  }, [state.query, allowedSort, defaultSort]);
  const visibility = useColumnVisibility(id, columns);
  const [exporting, setExporting] = useState(false);

  const serverQuery = useQuery({
    queryKey: [...(server?.queryKey ?? ["data-table", id]), query],
    queryFn: () => server!.fetchPage(query),
    enabled: server != null && (server.enabled ?? true),
    placeholderData: keepPreviousData,
  });

  const clientData = client?.data;
  const matching = useMemo(
    () => (clientData ? filterAndSort(clientData, query, columns, filters) : []),
    [clientData, query, columns, filters],
  );

  const page: PageResponse<T> | undefined = server ? serverQuery.data : paginate(matching, state.query.page, state.query.size);
  const loading = server ? serverQuery.isLoading : Boolean(client?.loading);
  const error = server ? serverQuery.error : client?.error;
  const retry = server ? () => void serverQuery.refetch() : client?.onRetry;
  const rows = page?.content ?? [];

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = server ? await fetchAllPages(server.fetchPage, query) : matching;
      downloadCsv(exportFileName, toCsv(all, visibility.visible));
    } catch (failure) {
      toast.error(readApiError(failure, "No se pudo exportar la tabla."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xl">
      <DataTableToolbar
        query={state.query}
        filters={filters}
        searchable={searchable}
        searchPlaceholder={searchPlaceholder}
        columns={columns}
        isVisible={visibility.isVisible}
        onToggleColumn={visibility.toggle}
        onSearch={state.setSearch}
        onFilter={(key, value) => state.setFilter(key, value, filters.find((filter) => filter.key === key)?.resets)}
        onClear={state.clearFilters}
        onExport={() => void exportCsv()}
        exporting={exporting}
        exportDisabled={!page || page.totalElements === 0}
        actions={actions}
      />
      {loading ? (
        <div className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" /> Cargando…
        </div>
      ) : error ? (
        <div className="p-4">
          <QueryErrorState
            title="No se pudieron cargar los datos."
            error={error}
            retrying={serverQuery.isFetching}
            onRetry={() => retry?.()}
          />
        </div>
      ) : rows.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">{emptyText}</p>
      ) : (
        <Table aria-busy={serverQuery.isFetching}>
          <TableHeader className="bg-muted/50">
            <TableRow>
              {visibility.visible.map((column) => {
                const field = sortKeyOf(column);
                const active = state.sortField === field;
                const Icon = !active ? ArrowUpDown : state.sortDirection === "asc" ? ArrowUp : ArrowDown;
                return (
                  <TableHead
                    key={column.id}
                    className={cellClass(column)}
                    aria-sort={active ? (state.sortDirection === "asc" ? "ascending" : "descending") : undefined}
                  >
                    {column.sortable ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-sm transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => state.toggleSort(field)}
                      >
                        {column.header}
                        <Icon className="h-4 w-4" aria-hidden />
                      </button>
                    ) : (
                      column.header
                    )}
                  </TableHead>
                );
              })}
              {rowActions ? <TableHead className="text-right">Acciones</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={rowKey(row)}
                className={cn("transition-colors duration-150", onRowClick && "cursor-pointer")}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {visibility.visible.map((column) => (
                  <TableCell key={column.id} className={cellClass(column)}>
                    {column.cell ? column.cell(row) : String(column.value(row) ?? "—")}
                  </TableCell>
                ))}
                {rowActions ? (
                  <TableCell className="text-right" onClick={(event) => event.stopPropagation()}>
                    {rowActions(row)}
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {page && !error && page.totalElements > 0 ? (
        <DataTablePagination
          page={page.page}
          size={state.query.size}
          totalElements={page.totalElements}
          totalPages={page.totalPages}
          pageSizes={pageSizes}
          onPage={state.setPage}
          onSize={state.setSize}
        />
      ) : null}
    </div>
  );
}
