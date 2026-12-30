import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { CatalogService } from "@/api/services/catalog";
import { getUnitsOfMeasure } from "@/api/services/unitOfMeasure";
import { labelOptions, masterOptions, nameIndex, type DataTableFilter } from "@/components/data-table";
import { QueryErrorState } from "@/components/QueryErrorState";
import { readRoles, useAuthStore } from "@/store/auth";
import { PRODUCT_TYPE_LABELS } from "./catalogLabels";

const LOOKUPS_STALE_MS = 60_000;
const INVENTORY_UOM_ROLES = ["ROLE_ADMIN", "ROLE_VENDOR", "ROLE_SUPPLIER", "ROLE_INVENTORY_MANAGER"];
const CATALOG_UOM_ROLES = ["ROLE_AUDITOR"];

export function useProductLookups({ units = true }: { units?: boolean } = {}) {
  const roles = readRoles(useAuthStore((state) => state.user));
  const inventoryUnits = roles.some((role) => INVENTORY_UOM_ROLES.includes(role));
  const catalogUnits = !inventoryUnits && roles.some((role) => CATALOG_UOM_ROLES.includes(role));
  const canReadUnits = units && (inventoryUnits || catalogUnits);

  const brandsQuery = useQuery({
    queryKey: ["catalog", "brands"],
    queryFn: () => CatalogService.brandOptions(),
    staleTime: LOOKUPS_STALE_MS,
  });
  const categoriesQuery = useQuery({
    queryKey: ["catalog", "categories"],
    queryFn: () => CatalogService.categoryOptions(),
    staleTime: LOOKUPS_STALE_MS,
  });
  const unitsQuery = useQuery({
    queryKey: ["catalog", "units", inventoryUnits ? "inventory" : "catalog"],
    queryFn: async () => {
      const rows = inventoryUnits ? await getUnitsOfMeasure() : await CatalogService.unitOptions();
      return rows.map((unit) => ({ id: unit.id, name: unit.abbreviation || unit.name }));
    },
    enabled: canReadUnits,
    staleTime: LOOKUPS_STALE_MS,
  });

  const brands = brandsQuery.data;
  const categories = categoriesQuery.data;
  const unitRows = unitsQuery.data;
  const names = useMemo(
    () => ({ brands: nameIndex(brands), categories: nameIndex(categories), units: nameIndex(unitRows) }),
    [brands, categories, unitRows],
  );
  const failed = [brandsQuery, categoriesQuery, unitsQuery].filter((query) => query.isError);

  const brandFilter = { key: "brandId", label: "Marca", options: masterOptions(brands) };
  const categoryFilter = { key: "categoryId", label: "Categoría", options: masterOptions(categories) };

  function productFilters<T>(): DataTableFilter<T>[] {
    return [
      { key: "type", label: "Tipo", options: labelOptions(PRODUCT_TYPE_LABELS) },
      brandFilter,
      categoryFilter,
      ...(canReadUnits ? [{ key: "unitOfMeasureId", label: "Unidad de medida", options: masterOptions(unitRows) }] : []),
    ];
  }

  return {
    brand: (id: number) => names.brands.get(String(id)) ?? "—",
    category: (id: number) => names.categories.get(String(id)) ?? "—",
    unit: (id: number) => names.units.get(String(id)) ?? "—",
    canReadUnits,
    brandFilter,
    categoryFilter,
    productFilters,
    failed,
  };
}

export function ProductLookupsNotice({ source }: { source: ReturnType<typeof useProductLookups> }) {
  const { failed } = source;
  if (failed.length === 0) return null;
  return (
    <QueryErrorState
      title="No se pudieron cargar los filtros del catálogo"
      error={failed[0].error}
      retrying={failed.some((query) => query.isFetching)}
      onRetry={() => failed.forEach((query) => void query.refetch())}
    />
  );
}
