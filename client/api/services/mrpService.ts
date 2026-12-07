import { http } from "../http";
import { cloneBoms, cloneManufacturingOrders } from "../../data/mrpFixtures";
import type {
  BomListQuery,
  BomResponse,
  CreateBomRequest,
  ManufacturingOrderResponse,
  MoListQuery,
  MrpFinishedProductList,
  MrpHubSummary,
  MrpReplenishmentPlan,
  MrpReplenishmentPlanRequest,
  RecordComponentScrapRequest,
} from "../../types/inventory/mrp";

const MOCK_LATENCY_MS = 180;
const DEMO_ACTOR = "demo.ops";

let mockBoms: BomResponse[] = cloneBoms();
let mockOrders: ManufacturingOrderResponse[] = cloneManufacturingOrders();
let nextScrapId = 1000;

function inventoryBaseUrl(): string | null {
  const base = import.meta.env.VITE_INVENTORY_API_URL;
  if (!base || typeof base !== "string" || base.trim() === "") {
    return null;
  }
  return base.replace(/\/$/, "");
}

/**
 * Mock unless inventory API base is set and mock is explicitly disabled.
 */
function useMrpMock(): boolean {
  if (import.meta.env.VITE_MRP_USE_MOCK === "true") return true;
  if (import.meta.env.VITE_MRP_USE_MOCK === "false" && inventoryBaseUrl()) {
    return false;
  }
  return !inventoryBaseUrl();
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type BomWire = {
  id: number;
  code: string;
  productId: number;
  outputQuantity: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  notes?: string | null;
  lines?: Array<{
    id: number;
    componentProductId: number;
    quantityPer: number;
  }>;
};

type OrderWire = {
  id: number;
  code: string;
  bomId: number;
  productId: number;
  warehouseId: number;
  quantityToProduce: number;
  quantityProduced: number;
  status: ManufacturingOrderResponse["status"];
  confirmedAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  components?: Array<{
    id: number;
    productId: number;
    plannedQuantity: number;
    consumedQuantity: number;
  }>;
};

function toBom(raw: BomWire): BomResponse {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.notes?.trim() || raw.code,
    productId: raw.productId,
    productSku: "",
    productName: "",
    productQty: raw.outputQuantity,
    uom: "",
    status: raw.status === "ARCHIVED" ? "RETIRED" : "ACTIVE",
    components: (raw.lines ?? []).map((line) => ({
      id: line.id,
      productId: line.componentProductId,
      productSku: "",
      productName: "",
      qtyPerUnit: line.quantityPer,
      uom: "",
    })),
    deletedAt: null,
    deletedBy: null,
    updatedAt: "",
  };
}

function toOrder(raw: OrderWire): ManufacturingOrderResponse {
  return {
    id: raw.id,
    name: raw.code,
    bomId: raw.bomId,
    bomCode: "",
    productId: raw.productId,
    productSku: "",
    productName: "",
    qtyToProduce: raw.quantityToProduce,
    qtyProduced: raw.quantityProduced,
    uom: "",
    status: raw.status,
    warehouseCode: String(raw.warehouseId),
    scheduledAt: raw.confirmedAt || raw.startedAt || raw.completedAt || "",
    startedAt: raw.startedAt ?? null,
    finishedAt: raw.completedAt ?? null,
    components: (raw.components ?? []).map((line) => ({
      id: line.id,
      productId: line.productId,
      productSku: "",
      productName: "",
      theoreticalQty: line.plannedQuantity,
      consumedQty: line.consumedQuantity,
      scrapQty: 0,
      uom: "",
    })),
    scraps: [],
  };
}

function matchesText(haystack: string, search?: string): boolean {
  if (!search?.trim()) return true;
  return haystack.toLowerCase().includes(search.trim().toLowerCase());
}

function cloneBom(b: BomResponse): BomResponse {
  return { ...b, components: b.components.map((c) => ({ ...c })) };
}

function cloneMo(mo: ManufacturingOrderResponse): ManufacturingOrderResponse {
  return {
    ...mo,
    components: mo.components.map((c) => ({ ...c })),
    scraps: mo.scraps.map((s) => ({ ...s })),
  };
}

function filterBoms(rows: BomResponse[], query: BomListQuery): BomResponse[] {
  return rows
    .filter((b) => (query.includeRetired ? true : b.status === "ACTIVE"))
    .filter((b) =>
      matchesText(
        [b.code, b.name, b.productSku, b.productName].join(" "),
        query.search,
      ),
    )
    .map(cloneBom)
    .sort((a, b) => a.code.localeCompare(b.code));
}

function filterOrders(
  rows: ManufacturingOrderResponse[],
  query: MoListQuery,
): ManufacturingOrderResponse[] {
  return rows
    .filter((mo) => {
      if (!query.status || query.status === "ALL") return true;
      if (query.status === "OPEN") {
        return (
          mo.status === "DRAFT" ||
          mo.status === "CONFIRMED" ||
          mo.status === "IN_PROGRESS"
        );
      }
      return mo.status === query.status;
    })
    .filter((mo) =>
      matchesText(
        [mo.name, mo.bomCode, mo.productSku, mo.productName, mo.warehouseCode].join(
          " ",
        ),
        query.search,
      ),
    )
    .map(cloneMo)
    .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
}

function summarize(
  boms: BomResponse[],
  orders: ManufacturingOrderResponse[],
): MrpHubSummary {
  return {
    bomActive: boms.filter((b) => b.status === "ACTIVE").length,
    bomRetired: boms.filter((b) => b.status === "RETIRED").length,
    moDraft: orders.filter((o) => o.status === "DRAFT").length,
    moOpen: orders.filter(
      (o) =>
        o.status === "DRAFT" ||
        o.status === "CONFIRMED" ||
        o.status === "IN_PROGRESS",
    ).length,
    moDone: orders.filter((o) => o.status === "DONE").length,
    moCancelled: orders.filter((o) => o.status === "CANCELLED").length,
    scrapEntries: orders.reduce((n, o) => n + o.scraps.length, 0),
  };
}

export const MrpService = {
  isMockMode: (): boolean => useMrpMock(),

  async getHubSummary(): Promise<MrpHubSummary> {
    if (!useMrpMock()) {
      const { data } = await http.get<MrpHubSummary>("/mrp/summary");
      return data;
    }
    await delay(MOCK_LATENCY_MS);
    return summarize(mockBoms, mockOrders);
  },

  async listBoms(query: BomListQuery = {}): Promise<BomResponse[]> {
    if (!useMrpMock()) {
      const { data } = await http.get<BomWire[]>("/mrp/boms");
      return filterBoms(data.map(toBom), query);
    }
    await delay(MOCK_LATENCY_MS);
    return filterBoms(mockBoms, query);
  },

  async getBom(id: number): Promise<BomResponse> {
    if (!useMrpMock()) {
      const { data } = await http.get<BomWire>(`/mrp/boms/${id}`);
      return toBom(data);
    }
    await delay(MOCK_LATENCY_MS);
    const found = mockBoms.find((b) => b.id === id);
    if (!found) throw new Error(`BOM ${id} no encontrado.`);
    return cloneBom(found);
  },

  async retireBom(id: number): Promise<BomResponse> {
    if (!useMrpMock()) {
      const { data } = await http.post<BomWire>(`/mrp/boms/${id}/archive`);
      return toBom(data);
    }
    await delay(MOCK_LATENCY_MS);
    const idx = mockBoms.findIndex((b) => b.id === id);
    if (idx < 0) throw new Error(`BOM ${id} no encontrado.`);
    const current = mockBoms[idx];
    if (current.status === "RETIRED") {
      throw new Error("La BOM ya está dada de baja.");
    }
    const retired: BomResponse = {
      ...current,
      status: "RETIRED",
      deletedAt: new Date().toISOString(),
      deletedBy: DEMO_ACTOR,
      updatedAt: new Date().toISOString(),
      components: current.components.map((c) => ({ ...c })),
    };
    mockBoms = mockBoms.map((b, i) => (i === idx ? retired : b));
    return cloneBom(retired);
  },

  async listOrders(query: MoListQuery = {}): Promise<ManufacturingOrderResponse[]> {
    if (!useMrpMock()) {
      const { data } = await http.get<OrderWire[]>("/mrp/manufacturing-orders");
      return filterOrders(data.map(toOrder), query);
    }
    await delay(MOCK_LATENCY_MS);
    return filterOrders(mockOrders, query);
  },

  async getOrder(id: number): Promise<ManufacturingOrderResponse> {
    if (!useMrpMock()) {
      const { data } = await http.get<OrderWire>(`/mrp/manufacturing-orders/${id}`);
      return toOrder(data);
    }
    await delay(MOCK_LATENCY_MS);
    const found = mockOrders.find((o) => o.id === id);
    if (!found) throw new Error(`Orden de fabricación ${id} no encontrada.`);
    return cloneMo(found);
  },

  async cancelOrder(id: number): Promise<ManufacturingOrderResponse> {
    if (!useMrpMock()) {
      const { data } = await http.post<OrderWire>(
        `/mrp/manufacturing-orders/${id}/cancel`,
      );
      return toOrder(data);
    }
    await delay(MOCK_LATENCY_MS);
    const idx = mockOrders.findIndex((o) => o.id === id);
    if (idx < 0) throw new Error(`Orden de fabricación ${id} no encontrada.`);
    const current = mockOrders[idx];
    if (current.status === "DONE" || current.status === "CANCELLED") {
      throw new Error("Solo se anulan órdenes abiertas (no hechas).");
    }
    const cancelled: ManufacturingOrderResponse = {
      ...cloneMo(current),
      status: "CANCELLED",
    };
    mockOrders = mockOrders.map((o, i) => (i === idx ? cancelled : o));
    return cloneMo(cancelled);
  },

  /**
   * Documented component scrap on an in-progress MO.
   * Creates a scrap entry (libro); does not delete stock rows.
   */
  async recordComponentScrap(
    orderId: number,
    request: RecordComponentScrapRequest,
  ): Promise<ManufacturingOrderResponse> {
    if (!useMrpMock()) {
      const { data } = await http.post<OrderWire>(
        `/mrp/manufacturing-orders/${orderId}/scraps`,
        request,
      );
      return toOrder(data);
    }
    await delay(MOCK_LATENCY_MS);
    const idx = mockOrders.findIndex((o) => o.id === orderId);
    if (idx < 0) throw new Error(`Orden de fabricación ${orderId} no encontrada.`);
    const current = mockOrders[idx];
    if (current.status !== "IN_PROGRESS") {
      throw new Error("El scrap documentado solo aplica en órdenes en progreso.");
    }
    if (!(request.qty > 0)) {
      throw new Error("La cantidad de scrap debe ser positiva.");
    }
    const reason = request.reason.trim();
    if (!reason) {
      throw new Error("Indica el motivo del scrap.");
    }
    const line = current.components.find((c) => c.productId === request.productId);
    if (!line) {
      throw new Error("El componente no pertenece a esta orden.");
    }
    const entry = {
      id: nextScrapId++,
      manufacturingOrderId: orderId,
      productId: line.productId,
      productSku: line.productSku,
      productName: line.productName,
      qty: request.qty,
      uom: line.uom,
      reason,
      recordedAt: new Date().toISOString(),
      recordedBy: DEMO_ACTOR,
    };
    const updated: ManufacturingOrderResponse = {
      ...cloneMo(current),
      components: current.components.map((c) =>
        c.productId === request.productId
          ? { ...c, scrapQty: c.scrapQty + request.qty }
          : { ...c },
      ),
      scraps: [...current.scraps.map((s) => ({ ...s })), entry],
    };
    mockOrders = mockOrders.map((o, i) => (i === idx ? updated : o));
    return cloneMo(updated);
  },

  async listFinishedProducts(): Promise<MrpFinishedProductList> {
    if (!useMrpMock()) {
      const { data } = await http.get<MrpFinishedProductList>("/mrp/finished-products");
      return data;
    }
    await delay(MOCK_LATENCY_MS);
    const products = mockBoms.map((bom) => ({
      productId: bom.productId,
      sku: bom.productSku || bom.code,
      name: bom.productName || bom.name,
      productType: "STORABLE",
      hasActiveRecipe: bom.status === "ACTIVE",
      activeBomId: bom.status === "ACTIVE" ? bom.id : null,
      activeBomCode: bom.status === "ACTIVE" ? bom.code : null,
      recipeComponentCount: bom.components.length,
      onHandQuantity: 0,
    }));
    return { lookbackMonthsHint: 3, products };
  },

  async createBom(request: CreateBomRequest): Promise<BomResponse> {
    if (!useMrpMock()) {
      const { data } = await http.post<BomWire>("/mrp/boms", request);
      const created = toBom(data);
      await http.post(`/mrp/boms/${created.id}/activate`).catch(() => undefined);
      return created;
    }
    await delay(MOCK_LATENCY_MS);
    const id = Math.max(0, ...mockBoms.map((b) => b.id)) + 1;
    const bom: BomResponse = {
      id,
      code: request.code.trim().toUpperCase(),
      name: request.notes?.trim() || request.code,
      productId: request.productId,
      productSku: "",
      productName: "",
      productQty: request.outputQuantity,
      uom: "UND",
      status: "ACTIVE",
      components: request.lines.map((line, index) => ({
        id: index + 1,
        productId: line.componentProductId,
        productSku: "",
        productName: "",
        qtyPerUnit: line.quantityPer,
        uom: "UND",
      })),
      deletedAt: null,
      deletedBy: null,
      updatedAt: new Date().toISOString(),
    };
    mockBoms = [...mockBoms, bom];
    return cloneBom(bom);
  },

  async planReplenishment(
    request: MrpReplenishmentPlanRequest,
  ): Promise<MrpReplenishmentPlan> {
    if (!useMrpMock()) {
      const { data } = await http.post<MrpReplenishmentPlan>(
        "/mrp/replenishment/plan",
        request,
      );
      return data;
    }
    await delay(MOCK_LATENCY_MS);
    const finished = request.finishedDemands.map((d) => {
      const bom = mockBoms.find(
        (b) => b.productId === d.productId && b.status === "ACTIVE",
      );
      return {
        productId: d.productId,
        sku: bom?.productSku ?? String(d.productId),
        name: bom?.productName ?? `Producto ${d.productId}`,
        bomId: bom?.id ?? null,
        bomCode: bom?.code ?? null,
        projectedQuantity: d.projectedQuantity,
        hasRecipe: Boolean(bom),
      };
    });
    const wear = new Map<
      number,
      { sku: string; name: string; required: number }
    >();
    for (const demand of request.finishedDemands) {
      const bom = mockBoms.find(
        (b) => b.productId === demand.productId && b.status === "ACTIVE",
      );
      if (!bom || demand.projectedQuantity <= 0) continue;
      for (const c of bom.components) {
        const need = c.qtyPerUnit * demand.projectedQuantity;
        const prev = wear.get(c.productId);
        wear.set(c.productId, {
          sku: c.productSku,
          name: c.productName,
          required: (prev?.required ?? 0) + need,
        });
      }
    }
    return {
      lookbackMonthsHint: 3,
      finished,
      components: [...wear.entries()].map(([productId, row]) => ({
        productId,
        sku: row.sku,
        name: row.name,
        requiredQuantity: row.required,
        onHandQuantity: 0,
        shortageQuantity: row.required,
      })),
    };
  },
};
