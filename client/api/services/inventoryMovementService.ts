import { http } from "../http";
import { pageFetcher } from "../pagination";
import type { OperationType } from "@/types/inventory/stockOps";

/** Mirrors StockDtos.MovementResponse. */
export type MovementRecord = {
  id: number;
  quantId: number | null;
  productId: number;
  warehouseId: number | null;
  internalLocationId: number | null;
  lotNumber: string | null;
  serialNumber: string | null;
  stockLotId: number | null;
  stockSerialId: number | null;
  quantityChange: number;
  balanceAfter: number | null;
  operationType: OperationType;
  reason: string | null;
  movementDate: string;
  referenceId: number | null;
  referenceService: string | null;
  cancelled: boolean;
};

export const INVENTORY_MOVEMENTS_KEY = ["inventory-movements"];

export const InventoryMovementService = {
  page: pageFetcher<MovementRecord>(http, "/v1/inventory-movements/page"),
};
