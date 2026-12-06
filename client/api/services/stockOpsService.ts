import { http } from "../http";
import {
  cloneCycleCounts,
  clonePickings,
  cloneStockDashboard,
  STOCK_ADJUSTMENT_ENTRY_POINTS,
} from "../../data/stockFixtures";
import { getProducts } from "./products";
import { getAllWarehouses } from "./warehouse";
import type {
  CreatePickingPayload,
  CycleCountListQuery,
  CycleCountResponse,
  OperationType,
  PickingListQuery,
  PickingResponse,
  PickingStatus,
  StockAdjustmentEntryPoint,
  StockDashboardSummary,
} from "../../types/inventory/stockOps";

const MOCK_LATENCY_MS = 180;

let mockPickings: PickingResponse[] = clonePickings();
let mockCycleCounts: CycleCountResponse[] = cloneCycleCounts();

function inventoryBaseUrl(): string | null {
  const base = import.meta.env.VITE_INVENTORY_API_URL;
  if (!base || typeof base !== "string" || base.trim() === "") {
    return null;
  }
  return base.replace(/\/$/, "");
}

/**
 * Mock unless an inventory API base is set and mock is explicitly disabled.
 */
function useStockMock(): boolean {
  if (import.meta.env.VITE_STOCK_USE_MOCK === "true") return true;
  if (import.meta.env.VITE_STOCK_USE_MOCK === "false" && inventoryBaseUrl()) {
    return false;
  }
  return !inventoryBaseUrl();
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function matchesText(haystack: string, search?: string): boolean {
  if (!search?.trim()) return true;
  return haystack.toLowerCase().includes(search.trim().toLowerCase());
}

function filterPickings(
  rows: PickingResponse[],
  query: PickingListQuery,
): PickingResponse[] {
  return rows
    .filter((p) => {
      if (query.status === "OPEN") {
        return p.status === "DRAFT" || p.status === "CONFIRMED";
      }
      if (query.status) return p.status === query.status;
      return true;
    })
    .filter((p) =>
      matchesText(
        [
          p.name,
          p.warehouseCode,
          p.operationType,
          p.sourceLocationCode,
          p.destLocationCode,
          ...p.lines.map((l) => `${l.productSku} ${l.productName}`),
        ].join(" "),
        query.search,
      ),
    )
    .map((p) => ({ ...p, lines: p.lines.map((l) => ({ ...l })) }))
    .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
}

function filterCycleCounts(
  rows: CycleCountResponse[],
  query: CycleCountListQuery,
): CycleCountResponse[] {
  return rows
    .filter((c) => {
      if (query.status === "OPEN") {
        return c.status === "DRAFT" || c.status === "IN_PROGRESS";
      }
      if (query.status) return c.status === query.status;
      return true;
    })
    .filter((c) =>
      matchesText(
        [
          c.name,
          c.warehouseCode,
          c.locationCode,
          ...c.lines.map((l) => `${l.productSku} ${l.productName}`),
        ].join(" "),
        query.search,
      ),
    )
    .map((c) => ({ ...c, lines: c.lines.map((l) => ({ ...l })) }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

type PickingWire = {
  id: number;
  code?: string;
  operationType: string;
  status: string;
  sourceWarehouseId?: number | null;
  destinationWarehouseId?: number | null;
  notes?: string | null;
  createdAt?: string;
  confirmedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  lines?: Array<{
    id: number;
    productId: number;
    quantity?: number;
    inventoryItemId?: number | null;
    lotNumber?: string | null;
    reserved?: boolean;
  }>;
};

type CatalogMaps = {
  products: Map<number, { sku: string; name: string; uom: string }>;
  warehouses: Map<number, string>;
};

async function loadCatalogMaps(): Promise<CatalogMaps> {
  const [products, warehouses] = await Promise.all([
    getProducts(),
    getAllWarehouses(),
  ]);
  return {
    products: new Map(
      products.map((product) => [
        product.id as number,
        {
          sku: product.sku,
          name: product.name,
          uom: product.unitOfMeasureName || "U",
        },
      ]),
    ),
    warehouses: new Map(
      warehouses.map((warehouse) => [warehouse.id, warehouse.name]),
    ),
  };
}

function toPicking(
  raw: PickingWire,
  catalogs?: CatalogMaps,
): PickingResponse {
  const lines = (raw.lines ?? []).map((line) => {
    const product = catalogs?.products.get(line.productId);
    const qty = line.quantity ?? 0;
    return {
      id: line.id,
      productId: line.productId,
      productSku: product?.sku ?? `P-${line.productId}`,
      productName: product?.name ?? `Producto #${line.productId}`,
      lotNumber: line.lotNumber ?? null,
      demandQty: qty,
      reservedQty: line.reserved ? qty : 0,
      doneQty: raw.status === "DONE" ? qty : 0,
      uom: product?.uom ?? "U",
    };
  });
  const totalDemandQty = lines.reduce((sum, line) => sum + line.demandQty, 0);
  const totalDoneQty = lines.reduce((sum, line) => sum + line.doneQty, 0);
  const sourceId = raw.sourceWarehouseId ?? null;
  const destId = raw.destinationWarehouseId ?? null;
  return {
    id: raw.id,
    name: raw.code ?? String(raw.id),
    operationType: raw.operationType as OperationType,
    status: raw.status as PickingStatus,
    sourceLocationCode:
      (sourceId != null && catalogs?.warehouses.get(sourceId)) ||
      placeCode(sourceId),
    destLocationCode:
      (destId != null && catalogs?.warehouses.get(destId)) || placeCode(destId),
    warehouseCode:
      (sourceId != null && catalogs?.warehouses.get(sourceId)) ||
      placeCode(sourceId),
    scheduledAt: raw.createdAt ?? "",
    confirmedAt: raw.confirmedAt ?? null,
    doneAt: raw.completedAt ?? null,
    cancelledAt: raw.cancelledAt ?? null,
    lines,
    totalDemandQty,
    totalDoneQty,
  };
}

type CycleCountWire = {
  id: number;
  code?: string;
  warehouseId?: number | null;
  status: CycleCountResponse["status"];
  createdAt?: string;
  completedAt?: string | null;
  cancelledAt?: string | null;
  lines?: Array<{
    id: number;
    productId: number;
    systemQuantity?: number;
    countedQuantity?: number | null;
    adjustmentDelta?: number | null;
  }>;
};

function placeCode(id: number | null | undefined): string {
  return id == null ? "—" : String(id);
}

function toCycleCount(raw: CycleCountWire): CycleCountResponse {
  const lines = (raw.lines ?? []).map((line) => ({
    id: line.id,
    productId: line.productId,
    productSku: "",
    productName: "",
    lotNumber: null,
    theoreticalQty: line.systemQuantity ?? 0,
    countedQty: line.countedQuantity ?? null,
    differenceQty: line.adjustmentDelta ?? null,
    uom: "",
  }));
  return {
    id: raw.id,
    name: raw.code ?? String(raw.id),
    warehouseCode: placeCode(raw.warehouseId),
    locationCode: "—",
    status: raw.status,
    createdAt: raw.createdAt ?? "",
    completedAt: raw.completedAt ?? null,
    cancelledAt: raw.cancelledAt ?? null,
    lines,
    lineCount: lines.length,
    varianceLineCount: lines.filter((line) => (line.differenceQty ?? 0) !== 0).length,
  };
}

export const StockOpsService = {
  isMockMode: (): boolean => useStockMock(),

  getDashboard: async (): Promise<StockDashboardSummary> => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      const openPickingCount = mockPickings.filter(
        (p) => p.status === "DRAFT" || p.status === "CONFIRMED",
      ).length;
      const pendingCycleCountCount = mockCycleCounts.filter(
        (c) => c.status === "DRAFT" || c.status === "IN_PROGRESS",
      ).length;
      const dashboard = cloneStockDashboard();
      return {
        ...dashboard,
        openPickingCount,
        pendingCycleCountCount,
      };
    }
    const response = await http.get<StockDashboardSummary>(
      "/inventory/stock-dashboard",
    );
    return response.data;
  },

  listPickings: async (
    query: PickingListQuery = {},
  ): Promise<PickingResponse[]> => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      return filterPickings(mockPickings, query);
    }
    const [response, catalogs] = await Promise.all([
      http.get<PickingWire[]>("/inventory/pickings"),
      loadCatalogMaps(),
    ]);
    return filterPickings(
      response.data.map((row) => toPicking(row, catalogs)),
      query,
    );
  },

  getPicking: async (id: number): Promise<PickingResponse> => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      const found = mockPickings.find((p) => p.id === id);
      if (!found) throw new Error(`Picking ${id} no encontrado.`);
      return { ...found, lines: found.lines.map((l) => ({ ...l })) };
    }
    const [response, catalogs] = await Promise.all([
      http.get<PickingWire>(`/inventory/pickings/${id}`),
      loadCatalogMaps(),
    ]);
    return toPicking(response.data, catalogs);
  },

  createPicking: async (payload: CreatePickingPayload): Promise<PickingResponse> => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      const id = Math.max(0, ...mockPickings.map((row) => row.id)) + 1;
      const created: PickingResponse = {
        id,
        name: payload.code.trim().toUpperCase(),
        operationType: payload.operationType,
        status: "DRAFT",
        sourceLocationCode: String(payload.sourceWarehouseId),
        destLocationCode: payload.destinationWarehouseId
          ? String(payload.destinationWarehouseId)
          : "—",
        warehouseCode: String(payload.sourceWarehouseId),
        scheduledAt: new Date().toISOString(),
        confirmedAt: null,
        doneAt: null,
        cancelledAt: null,
        totalDemandQty: payload.lines.reduce((sum, line) => sum + line.quantity, 0),
        totalDoneQty: 0,
        lines: payload.lines.map((line, index) => ({
          id: id * 100 + index,
          productId: line.productId,
          productSku: `P-${line.productId}`,
          productName: `Producto #${line.productId}`,
          lotNumber: line.lotNumber ?? null,
          demandQty: line.quantity,
          reservedQty: 0,
          doneQty: 0,
          uom: "U",
        })),
      };
      mockPickings = [created, ...mockPickings];
      return { ...created, lines: created.lines.map((line) => ({ ...line })) };
    }
    const [response, catalogs] = await Promise.all([
      http.post<PickingWire>("/inventory/pickings", payload),
      loadCatalogMaps(),
    ]);
    return toPicking(response.data, catalogs);
  },

  confirmPicking: async (id: number): Promise<PickingResponse> => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      const current = mockPickings.find((row) => row.id === id);
      if (!current) throw new Error(`Picking ${id} no encontrado.`);
      if (current.status !== "DRAFT") {
        throw new Error("Solo se confirma un picking en borrador.");
      }
      const confirmed: PickingResponse = {
        ...current,
        status: "CONFIRMED",
        confirmedAt: new Date().toISOString(),
        lines: current.lines.map((line) => ({
          ...line,
          reservedQty:
            current.operationType === "RECEIPT" ? 0 : line.demandQty,
        })),
      };
      mockPickings = mockPickings.map((row) => (row.id === id ? confirmed : row));
      return { ...confirmed, lines: confirmed.lines.map((line) => ({ ...line })) };
    }
    const [response, catalogs] = await Promise.all([
      http.post<PickingWire>(`/inventory/pickings/${id}/confirm`),
      loadCatalogMaps(),
    ]);
    return toPicking(response.data, catalogs);
  },

  completePicking: async (id: number): Promise<PickingResponse> => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      const current = mockPickings.find((row) => row.id === id);
      if (!current) throw new Error(`Picking ${id} no encontrado.`);
      if (current.status !== "CONFIRMED") {
        throw new Error("Solo se completa un picking confirmado.");
      }
      const done: PickingResponse = {
        ...current,
        status: "DONE",
        doneAt: new Date().toISOString(),
        totalDoneQty: current.totalDemandQty,
        lines: current.lines.map((line) => ({
          ...line,
          reservedQty: 0,
          doneQty: line.demandQty,
        })),
      };
      mockPickings = mockPickings.map((row) => (row.id === id ? done : row));
      return { ...done, lines: done.lines.map((line) => ({ ...line })) };
    }
    const [response, catalogs] = await Promise.all([
      http.post<PickingWire>(`/inventory/pickings/${id}/complete`),
      loadCatalogMaps(),
    ]);
    return toPicking(response.data, catalogs);
  },

  /**
   * Cancel / reverse a picking document. Never physical delete.
   * API: POST /inventory/pickings/{id}/cancel
   */
  cancelPicking: async (id: number): Promise<PickingResponse> => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      const current = mockPickings.find((p) => p.id === id);
      if (!current) throw new Error(`Picking ${id} no encontrado.`);
      if (current.status === "DONE") {
        throw new Error("Un picking hecho no se anula aquí; use reverso.");
      }
      if (current.status === "CANCELLED") {
        return { ...current, lines: current.lines.map((l) => ({ ...l })) };
      }
      const cancelled: PickingResponse = {
        ...current,
        status: "CANCELLED",
        cancelledAt: new Date().toISOString(),
        lines: current.lines.map((l) => ({
          ...l,
          reservedQty: 0,
        })),
      };
      mockPickings = mockPickings.map((p) => (p.id === id ? cancelled : p));
      return { ...cancelled, lines: cancelled.lines.map((l) => ({ ...l })) };
    }
    const [response, catalogs] = await Promise.all([
      http.post<PickingWire>(`/inventory/pickings/${id}/cancel`),
      loadCatalogMaps(),
    ]);
    return toPicking(response.data, catalogs);
  },

  listCycleCounts: async (
    query: CycleCountListQuery = {},
  ): Promise<CycleCountResponse[]> => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      return filterCycleCounts(mockCycleCounts, query);
    }
    const response = await http.get<CycleCountWire[]>("/inventory/cycle-counts");
    return filterCycleCounts(response.data.map(toCycleCount), query);
  },

  /**
   * Cancel an open cycle count. Never physical delete.
   * API: POST /inventory/cycle-counts/{id}/cancel
   */
  cancelCycleCount: async (id: number): Promise<CycleCountResponse> => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      const current = mockCycleCounts.find((c) => c.id === id);
      if (!current) throw new Error(`Conteo ${id} no encontrado.`);
      if (current.status === "DONE") {
        throw new Error(
          "Un conteo hecho no se anula; las diferencias ya son movimientos del libro.",
        );
      }
      if (current.status === "CANCELLED") {
        return { ...current, lines: current.lines.map((l) => ({ ...l })) };
      }
      const cancelled: CycleCountResponse = {
        ...current,
        status: "CANCELLED",
        cancelledAt: new Date().toISOString(),
      };
      mockCycleCounts = mockCycleCounts.map((c) =>
        c.id === id ? cancelled : c,
      );
      return { ...cancelled, lines: cancelled.lines.map((l) => ({ ...l })) };
    }
    const response = await http.post<CycleCountWire>(
      `/inventory/cycle-counts/${id}/cancel`,
    );
    return toCycleCount(response.data);
  },

  listAdjustmentEntryPoints: async (): Promise<
    StockAdjustmentEntryPoint[]
  > => {
    if (useStockMock()) {
      await delay(MOCK_LATENCY_MS);
      return STOCK_ADJUSTMENT_ENTRY_POINTS.map((e) => ({ ...e }));
    }
    return STOCK_ADJUSTMENT_ENTRY_POINTS.map((entry) => ({ ...entry }));
  },

  /** Test/demo helper — resets in-memory fixtures. */
  resetMockStore: (): void => {
    if (!useStockMock()) return;
    mockPickings = clonePickings();
    mockCycleCounts = cloneCycleCounts();
  },
};
