import { useQuery } from "@tanstack/react-query";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { Button } from "@/components/ui/button";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { readApiError } from "@/lib/apiError";
import { LOCATION_KIND_LABELS } from "@/types/inventory/stockOps";

const LOCATIONS_STALE_MS = 60_000;

export function locationsKey(warehouseId: number | "") {
  return ["internal-locations", warehouseId] as const;
}

export function useInternalLocations(warehouseId: number | "" | null | undefined) {
  const id = warehouseId ?? "";
  return useQuery({
    queryKey: locationsKey(id),
    queryFn: () => InventoryLedgerService.locations(Number(id)),
    enabled: id !== "",
    staleTime: LOCATIONS_STALE_MS,
  });
}

export function InternalLocationSelect({
  id,
  warehouseId,
  value,
  onChange,
  placeholder = "Ubicación predeterminada",
}: {
  id?: string;
  warehouseId: number | "" | null | undefined;
  value: number | "";
  onChange: (value: number | "") => void;
  placeholder?: string;
}) {
  const query = useInternalLocations(warehouseId);
  if (query.isError) {
    return (
      <div className="flex items-center gap-2 text-sm text-destructive">
        <span>{readApiError(query.error, "No se pudieron cargar las ubicaciones.")}</span>
        <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
          Reintentar
        </Button>
      </div>
    );
  }
  return (
    <SearchableDropdown<number>
      id={id}
      options={(query.data ?? []).map((location) => ({
        value: location.id,
        label: `${location.code} — ${location.name}`,
        keywords: LOCATION_KIND_LABELS[location.locationType],
      }))}
      value={value}
      onValueChange={onChange}
      placeholder={query.isLoading ? "Cargando ubicaciones…" : placeholder}
      searchPlaceholder="Buscar ubicación…"
      emptyText="Sin ubicaciones."
      disabled={warehouseId == null || warehouseId === ""}
      clearable
    />
  );
}
