import { http } from "../http";
import { productLabel, warehouseLabel, type InventoryLabels } from "./inventoryLabels";
import {
  OPEN_MO_STATUSES,
  type CreateMoRequest,
  type ManufacturingOrderResponse,
  type ManufacturingOrderStatus,
  type MoCostComparison,
  type MoCycle,
  type MoListQuery,
  type MoMaterialEntry,
  type MoMaterialEntryRequest,
  type MoTransition,
  type ReviseMoRequest,
} from "../../types/inventory/mrp";

const BOMS_URL = "/mrp/boms";
const ORDERS_URL = "/mrp/manufacturing-orders";

export const MO_QUERY_KEY = ["mrp-orders"] as const;
export const MO_SUMMARY_QUERY_KEY = ["mrp-hub-summary"] as const;

/** Mirrors ManufacturingOrderDtos.Response. */
type OrderWire = {
  id: number;
  code: string;
  bomId: number;
  productId: number;
  warehouseId: number;
  quantityToProduce: number;
  quantityProduced: number;
  status: ManufacturingOrderStatus;
  notes: string | null;
  confirmedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  components: Array<{
    id: number;
    productId: number;
    plannedQuantity: number;
    consumedQuantity: number;
    scrappedQuantity: number;
    consumptionRecorded: boolean;
  }>;
  legalEntityId: number | null;
  cycle: number | null;
  cycleLabel: string | null;
  clientId: number | null;
  salesOrderRef: string | null;
  createdAt: string | null;
  cancelledAt: string | null;
  cancellable: boolean;
  componentsConsumed: boolean;
  materialEntries: Array<Omit<MoMaterialEntry, "productSku" | "productName" | "uom">>;
  costComparison: MoCostComparison | null;
};

function withProduct<T extends { productId: number }>(row: T, labels?: InventoryLabels) {
  const product = productLabel(labels, row.productId);
  return { ...row, productSku: product.sku, productName: product.name, uom: product.uom };
}

export function labelOrder(
  order: ManufacturingOrderResponse,
  labels?: InventoryLabels,
): ManufacturingOrderResponse {
  return {
    ...withProduct(order, labels),
    warehouseCode: warehouseLabel(labels, order.warehouseId),
    components: order.components.map((component) => withProduct(component, labels)),
    materialEntries: order.materialEntries.map((entry) => withProduct(entry, labels)),
  };
}

function toOrder(raw: OrderWire, bomCodes: Map<number, string>): ManufacturingOrderResponse {
  return labelOrder({
    id: raw.id,
    name: raw.code,
    bomId: raw.bomId,
    bomCode: bomCodes.get(raw.bomId) ?? `#${raw.bomId}`,
    productId: raw.productId,
    productSku: "",
    productName: "",
    qtyToProduce: raw.quantityToProduce,
    qtyProduced: raw.quantityProduced,
    uom: "",
    status: raw.status,
    warehouseId: raw.warehouseId,
    warehouseCode: "",
    notes: raw.notes,
    legalEntityId: raw.legalEntityId,
    cycle: raw.cycle,
    cycleLabel: raw.cycleLabel,
    clientId: raw.clientId,
    salesOrderRef: raw.salesOrderRef,
    createdAt: raw.createdAt,
    confirmedAt: raw.confirmedAt,
    startedAt: raw.startedAt,
    finishedAt: raw.completedAt,
    cancelledAt: raw.cancelledAt,
    cancellable: raw.cancellable,
    componentsConsumed: raw.componentsConsumed,
    components: (raw.components ?? []).map((line) => ({
      id: line.id,
      productId: line.productId,
      productSku: "",
      productName: "",
      theoreticalQty: line.plannedQuantity,
      consumedQty: line.consumedQuantity,
      scrappedQty: line.scrappedQuantity,
      consumptionRecorded: line.consumptionRecorded,
      uom: "",
    })),
    materialEntries: (raw.materialEntries ?? []).map((entry) => ({
      ...entry,
      productSku: "",
      productName: "",
      uom: "",
    })),
    costComparison: raw.costComparison,
  });
}

async function loadBomCodes(): Promise<Map<number, string>> {
  const { data } = await http.get<Array<{ id: number; code: string }>>(BOMS_URL);
  return new Map(data.map((bom) => [bom.id, bom.code]));
}

/** Loads recipe codes first so a failure there never follows an applied change. */
async function write(send: () => Promise<{ data: OrderWire }>) {
  const bomCodes = await loadBomCodes();
  const { data } = await send();
  return toOrder(data, bomCodes);
}

export function filterOrders(
  rows: ManufacturingOrderResponse[],
  query: MoListQuery,
): ManufacturingOrderResponse[] {
  const needle = query.search?.trim().toLowerCase();
  return rows
    .filter((mo) => {
      if (!query.status || query.status === "ALL") return true;
      if (query.status === "OPEN") return OPEN_MO_STATUSES.includes(mo.status);
      return mo.status === query.status;
    })
    .filter((mo) => query.legalEntityId == null || mo.legalEntityId === query.legalEntityId)
    .filter(
      (mo) =>
        !needle ||
        [mo.name, mo.bomCode, mo.productSku, mo.productName, mo.warehouseCode, mo.salesOrderRef ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(needle),
    )
    .sort((a, b) => b.id - a.id);
}

export const ManufacturingOrderService = {
  async list(): Promise<ManufacturingOrderResponse[]> {
    const [{ data }, bomCodes] = await Promise.all([
      http.get<OrderWire[]>(ORDERS_URL),
      loadBomCodes(),
    ]);
    return data.map((order) => toOrder(order, bomCodes));
  },

  async get(id: number): Promise<ManufacturingOrderResponse> {
    const [{ data }, bomCodes] = await Promise.all([
      http.get<OrderWire>(`${ORDERS_URL}/${id}`),
      loadBomCodes(),
    ]);
    return toOrder(data, bomCodes);
  },

  async cycles(): Promise<MoCycle[]> {
    const { data } = await http.get<MoCycle[]>(`${ORDERS_URL}/cycles`);
    return data;
  },

  create(request: CreateMoRequest) {
    return write(() => http.post<OrderWire>(ORDERS_URL, request));
  },

  revise(id: number, request: ReviseMoRequest) {
    return write(() => http.put<OrderWire>(`${ORDERS_URL}/${id}`, request));
  },

  transition(id: number, action: MoTransition) {
    return write(() => http.post<OrderWire>(`${ORDERS_URL}/${id}/${action}`));
  },

  recordConsumption(id: number, request: MoMaterialEntryRequest) {
    return write(() => http.post<OrderWire>(`${ORDERS_URL}/${id}/consumptions`, request));
  },

  recordScrap(id: number, request: MoMaterialEntryRequest) {
    return write(() => http.post<OrderWire>(`${ORDERS_URL}/${id}/scraps`, request));
  },
};
