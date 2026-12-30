import { useMemo } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { loadProductMasters } from "@/api/services/inventoryLabels";
import { getPurchaseOrders } from "@/api/services/purchase-order";
import { getSuppliers } from "@/api/services/supplier";
import { getAllWarehouses } from "@/api/services/warehouse";
import type { SearchableOption } from "@/components/ui/searchable-dropdown";
import { ORDER_STATUS_LABELS } from "@/types/inventory/procurement";

export const MASTERS_STALE_MS = 60_000;

export type MasterQuery = Pick<UseQueryResult<unknown>, "isError" | "error" | "refetch" | "isFetching">;

export function useSupplierOptions(enabled = true) {
  const query = useQuery({ queryKey: ["suppliers"], queryFn: getSuppliers, staleTime: MASTERS_STALE_MS, enabled });
  const rows = query.data ?? [];
  const options = useMemo<SearchableOption<number>[]>(
    () => (query.data ?? []).map((row) => ({ value: row.id, label: row.name, keywords: row.taxId ?? undefined })),
    [query.data],
  );
  const nameOf = (id: number) => rows.find((row) => row.id === id)?.name ?? `Proveedor #${id}`;
  return { query, rows, options, nameOf };
}

export function useProductOptions(enabled = true) {
  const query = useQuery({
    queryKey: ["inventory-labels", "products"],
    queryFn: loadProductMasters,
    staleTime: MASTERS_STALE_MS,
    enabled,
  });
  const rows = query.data ?? [];
  const options = useMemo<SearchableOption<number>[]>(
    () =>
      (query.data ?? []).map((row) => ({
        value: row.id,
        label: row.sku ? `${row.name} · ${row.sku}` : row.name,
        keywords: row.sku ?? undefined,
      })),
    [query.data],
  );
  const byId = useMemo(() => new Map((query.data ?? []).map((row) => [row.id, row])), [query.data]);
  const nameOf = (id: number) => byId.get(id)?.name ?? `Producto #${id}`;
  return { query, rows, options, byId, nameOf };
}

export function useWarehouseOptions(enabled = true) {
  const query = useQuery({
    queryKey: ["inventory-warehouses"],
    queryFn: getAllWarehouses,
    staleTime: MASTERS_STALE_MS,
    enabled,
  });
  const rows = query.data ?? [];
  const options = useMemo<SearchableOption<number>[]>(
    () =>
      (query.data ?? []).map((row) => ({
        value: row.id,
        label: row.name,
        keywords: [row.code, row.locationAddress].filter(Boolean).join(" "),
      })),
    [query.data],
  );
  const nameOf = (id: number) => rows.find((row) => row.id === id)?.name ?? `Almacén #${id}`;
  return { query, rows, options, nameOf };
}

export function usePurchaseOrderOptions(enabled = true) {
  const query = useQuery({ queryKey: ["purchase-orders"], queryFn: () => getPurchaseOrders(), enabled });
  const rows = query.data ?? [];
  const toOption = (row: (typeof rows)[number]): SearchableOption<number> => ({
    value: row.id,
    label: `OC-${row.id} · ${row.supplier?.name ?? "Proveedor"} · ${ORDER_STATUS_LABELS[row.status] ?? row.status}`,
    keywords: row.reference ?? undefined,
  });
  return { query, rows, toOption };
}

export function selectedId(value: number | ""): number | null {
  return value === "" ? null : Number(value);
}
