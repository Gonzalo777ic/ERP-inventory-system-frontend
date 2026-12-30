import { http } from "../http";
import {
  productLabel,
  warehouseLabel,
  type InventoryLabels,
} from "./inventoryLabels";
import {
  OPEN_CYCLE_COUNT_STATUSES,
  OPEN_PICKING_STATUSES,
  type CreateCycleCountPayload,
  type CreatePickingPayload,
  type CycleCountListQuery,
  type CycleCountResponse,
  type CycleCountStatus,
  type OperationType,
  type PickingListQuery,
  type PickingResponse,
  type PickingStatus,
  type StockDashboardSummary,
} from "../../types/inventory/stockOps";

const DASHBOARD_URL = "/inventory/stock-dashboard";
const PICKINGS_URL = "/inventory/pickings";
const CYCLE_COUNTS_URL = "/inventory/cycle-counts";

/** Mirrors PickingDtos.PickingResponse. */
type PickingWire = {
  id: number;
  companyId: number;
  code: string;
  operationType: OperationType;
  status: PickingStatus;
  sourceWarehouseId: number | null;
  destinationWarehouseId: number | null;
  notes: string | null;
  createdAt: string | null;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdBy: string | null;
  lines: Array<{
    id: number;
    productId: number;
    quantity: number;
    inventoryItemId: number | null;
    lotNumber: string | null;
    serialNumber: string | null;
    sourceLocationId: number | null;
    destinationLocationId: number | null;
    reserved: boolean;
  }>;
};

/** Mirrors CycleCountDtos.CycleCountResponse. */
type CycleCountWire = {
  id: number;
  companyId: number;
  code: string;
  warehouseId: number;
  status: CycleCountStatus;
  notes: string | null;
  createdAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdBy: string | null;
  lines: Array<{
    id: number;
    productId: number;
    inventoryItemId: number;
    systemQuantity: number;
    countedQuantity: number | null;
    adjustmentDelta: number | null;
  }>;
};

function toPicking(raw: PickingWire): PickingResponse {
  return labelPicking({
    id: raw.id,
    name: raw.code,
    operationType: raw.operationType,
    status: raw.status,
    sourceWarehouseId: raw.sourceWarehouseId,
    destinationWarehouseId: raw.destinationWarehouseId,
    sourceLocationCode: "",
    destLocationCode: "",
    warehouseCode: "",
    scheduledAt: raw.createdAt ?? "",
    confirmedAt: raw.confirmedAt,
    doneAt: raw.completedAt,
    cancelledAt: raw.cancelledAt,
    lines: (raw.lines ?? []).map((line) => ({
      id: line.id,
      productId: line.productId,
      productSku: "",
      productName: "",
      lotNumber: line.lotNumber,
      serialNumber: line.serialNumber,
      sourceLocationId: line.sourceLocationId,
      destinationLocationId: line.destinationLocationId,
      quantity: line.quantity,
      reserved: line.reserved,
      uom: "",
    })),
  });
}

function toCycleCount(raw: CycleCountWire): CycleCountResponse {
  const lines = (raw.lines ?? []).map((line) => ({
    id: line.id,
    productId: line.productId,
    inventoryItemId: line.inventoryItemId,
    productSku: "",
    productName: "",
    theoreticalQty: line.systemQuantity,
    countedQty: line.countedQuantity,
    differenceQty: line.adjustmentDelta,
    uom: "",
  }));
  return labelCycleCount({
    id: raw.id,
    name: raw.code,
    warehouseId: raw.warehouseId,
    warehouseCode: "",
    status: raw.status,
    notes: raw.notes,
    createdAt: raw.createdAt ?? "",
    startedAt: raw.startedAt,
    completedAt: raw.completedAt,
    cancelledAt: raw.cancelledAt,
    lines,
    lineCount: lines.length,
    varianceLineCount: lines.filter((line) => (line.differenceQty ?? 0) !== 0).length,
  });
}

export function labelPicking(
  picking: PickingResponse,
  labels?: InventoryLabels,
): PickingResponse {
  const source = warehouseLabel(labels, picking.sourceWarehouseId);
  return {
    ...picking,
    sourceLocationCode: source,
    destLocationCode: warehouseLabel(labels, picking.destinationWarehouseId),
    warehouseCode: source,
    lines: picking.lines.map((line) => {
      const product = productLabel(labels, line.productId);
      return { ...line, productSku: product.sku, productName: product.name, uom: product.uom };
    }),
  };
}

export function labelCycleCount(
  count: CycleCountResponse,
  labels?: InventoryLabels,
): CycleCountResponse {
  return {
    ...count,
    warehouseCode: warehouseLabel(labels, count.warehouseId),
    lines: count.lines.map((line) => {
      const product = productLabel(labels, line.productId);
      return { ...line, productSku: product.sku, productName: product.name, uom: product.uom };
    }),
  };
}

function matchesText(parts: string[], search?: string): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) return true;
  return parts.join(" ").toLowerCase().includes(needle);
}

/** The API has no status or text filters, so lists are filtered on the client. */
export function filterPickings(
  rows: PickingResponse[],
  query: PickingListQuery,
): PickingResponse[] {
  return rows
    .filter((p) => {
      if (!query.status) return true;
      if (query.status === "OPEN") return OPEN_PICKING_STATUSES.includes(p.status);
      return p.status === query.status;
    })
    .filter((p) =>
      matchesText(
        [
          p.name,
          p.operationType,
          p.sourceLocationCode,
          p.destLocationCode,
          ...p.lines.map((l) => `${l.productSku} ${l.productName}`),
        ],
        query.search,
      ),
    )
    .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
}

export function filterCycleCounts(
  rows: CycleCountResponse[],
  query: CycleCountListQuery,
): CycleCountResponse[] {
  return rows
    .filter((c) => {
      if (!query.status) return true;
      if (query.status === "OPEN") return OPEN_CYCLE_COUNT_STATUSES.includes(c.status);
      return c.status === query.status;
    })
    .filter((c) =>
      matchesText(
        [c.name, c.warehouseCode, ...c.lines.map((l) => `${l.productSku} ${l.productName}`)],
        query.search,
      ),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function pickingAction(
  id: number,
  action: "confirm" | "complete" | "cancel",
): Promise<PickingResponse> {
  const { data } = await http.post<PickingWire>(`${PICKINGS_URL}/${id}/${action}`);
  return toPicking(data);
}

export const StockOpsService = {
  getDashboard: async (): Promise<StockDashboardSummary> => {
    const { data } = await http.get<StockDashboardSummary>(DASHBOARD_URL);
    return data;
  },

  listPickings: async (query: PickingListQuery = {}): Promise<PickingResponse[]> => {
    const { data } = await http.get<PickingWire[]>(PICKINGS_URL);
    return filterPickings(data.map(toPicking), query);
  },

  getPicking: async (id: number): Promise<PickingResponse> => {
    const { data } = await http.get<PickingWire>(`${PICKINGS_URL}/${id}`);
    return toPicking(data);
  },

  createPicking: async (payload: CreatePickingPayload): Promise<PickingResponse> => {
    const { data } = await http.post<PickingWire>(PICKINGS_URL, payload);
    return toPicking(data);
  },

  confirmPicking: (id: number): Promise<PickingResponse> => pickingAction(id, "confirm"),

  completePicking: (id: number): Promise<PickingResponse> => pickingAction(id, "complete"),

  /** Cancels a picking document. Never a physical delete. */
  cancelPicking: (id: number): Promise<PickingResponse> => pickingAction(id, "cancel"),

  listCycleCounts: async (query: CycleCountListQuery = {}): Promise<CycleCountResponse[]> => {
    const { data } = await http.get<CycleCountWire[]>(CYCLE_COUNTS_URL);
    return filterCycleCounts(data.map(toCycleCount), query);
  },

  /** The server snapshots the system quantity of each quant. */
  createCycleCount: async (payload: CreateCycleCountPayload): Promise<CycleCountResponse> => {
    const { data } = await http.post<CycleCountWire>(CYCLE_COUNTS_URL, payload);
    return toCycleCount(data);
  },

  startCycleCount: async (id: number): Promise<CycleCountResponse> => {
    const { data } = await http.post<CycleCountWire>(`${CYCLE_COUNTS_URL}/${id}/start`);
    return toCycleCount(data);
  },

  recordCycleCountLine: async (
    id: number,
    lineId: number,
    countedQuantity: number,
  ): Promise<CycleCountResponse> => {
    const { data } = await http.post<CycleCountWire>(
      `${CYCLE_COUNTS_URL}/${id}/lines/${lineId}/count`,
      { countedQuantity },
    );
    return toCycleCount(data);
  },

  /** Applies the differences as adjustment movements. */
  completeCycleCount: async (id: number): Promise<CycleCountResponse> => {
    const { data } = await http.post<CycleCountWire>(`${CYCLE_COUNTS_URL}/${id}/complete`);
    return toCycleCount(data);
  },

  /** Cancels an open cycle count. Never a physical delete. */
  cancelCycleCount: async (id: number): Promise<CycleCountResponse> => {
    const { data } = await http.post<CycleCountWire>(`${CYCLE_COUNTS_URL}/${id}/cancel`);
    return toCycleCount(data);
  },
};
