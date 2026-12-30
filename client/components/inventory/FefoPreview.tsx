import { useQuery } from "@tanstack/react-query";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { readApiError } from "@/lib/apiError";
import type { OperationType } from "@/types/inventory/stockOps";
import { dateOnly } from "./inventoryLedgerUi";

const FEFO_STALE_MS = 15_000;

/** Shows which lots FEFO will take for an outflow. */
export function FefoPreview({
  productId,
  warehouseId,
  locationId,
  quantity,
  operationType,
}: {
  productId: number | "";
  warehouseId: number | "";
  locationId: number | "";
  quantity: number;
  operationType: OperationType;
}) {
  const enabled = productId !== "" && warehouseId !== "" && Number.isInteger(quantity) && quantity > 0;
  const query = useQuery({
    queryKey: ["fefo", productId, warehouseId, locationId, quantity, operationType],
    queryFn: () =>
      InventoryLedgerService.fefo({
        productId: Number(productId),
        warehouseId: Number(warehouseId),
        locationId: locationId === "" ? undefined : locationId,
        quantity,
        operationType,
      }),
    enabled,
    retry: false,
    staleTime: FEFO_STALE_MS,
  });
  if (!enabled) return null;
  if (query.isLoading) return <p className="text-xs text-muted-foreground">Buscando lotes por vencimiento…</p>;
  if (query.isError) {
    return <p className="text-xs text-destructive">{readApiError(query.error, "No se pudo calcular FEFO.")}</p>;
  }
  return (
    <p className="text-xs text-muted-foreground">
      FEFO:{" "}
      {(query.data ?? [])
        .map(
          (row) =>
            `${row.serialNumber ?? row.lotNumber} × ${row.quantity} (${row.location}${
              row.expirationDate ? `, vence ${dateOnly(row.expirationDate)}` : ""
            })`,
        )
        .join(" · ")}
    </p>
  );
}
