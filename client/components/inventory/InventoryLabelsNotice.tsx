import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  buildProductLabels,
  loadProductMasters,
  loadUnitLabels,
  loadWarehouseLabels,
  type InventoryLabels,
} from "@/api/services/inventoryLabels";
import { QueryErrorState } from "@/components/QueryErrorState";

const LABELS_STALE_MS = 60_000;

/** Catalog names for documents that only carry ids. Failures are reported, not hidden. */
export function useInventoryLabels({ warehouses = true }: { warehouses?: boolean } = {}) {
  const productsQuery = useQuery({
    queryKey: ["inventory-labels", "products"],
    queryFn: loadProductMasters,
    staleTime: LABELS_STALE_MS,
  });
  const unitsQuery = useQuery({
    queryKey: ["inventory-labels", "units"],
    queryFn: loadUnitLabels,
    staleTime: LABELS_STALE_MS,
  });
  const warehousesQuery = useQuery({
    queryKey: ["inventory-labels", "warehouses"],
    queryFn: loadWarehouseLabels,
    staleTime: LABELS_STALE_MS,
    enabled: warehouses,
  });

  const labels = useMemo<InventoryLabels>(
    () => ({
      products: buildProductLabels(productsQuery.data, unitsQuery.data),
      warehouses: warehousesQuery.data ?? new Map<number, string>(),
    }),
    [productsQuery.data, unitsQuery.data, warehousesQuery.data],
  );

  const failed = [productsQuery, unitsQuery, warehousesQuery].filter((query) => query.isError);

  return {
    labels,
    error: failed[0]?.error ?? null,
    retrying: failed.some((query) => query.isFetching),
    retry: () => failed.forEach((query) => void query.refetch()),
  };
}

export function InventoryLabelsNotice({
  source,
}: {
  source: ReturnType<typeof useInventoryLabels>;
}) {
  if (!source.error) return null;
  return (
    <QueryErrorState
      title="No se pudieron cargar los nombres del catálogo"
      error={source.error}
      retrying={source.retrying}
      onRetry={source.retry}
    />
  );
}
