import { http } from "../http";
import { productLabel, type InventoryLabels } from "./inventoryLabels";
import {
  type BomListQuery,
  type BomResponse,
  type BomStatus,
  type CreateBomRequest,
  type MrpFinishedProductList,
  type MrpHubSummary,
  type MrpReplenishmentPlan,
  type MrpReplenishmentPlanRequest,
} from "../../types/inventory/mrp";

const BOMS_URL = "/mrp/boms";

/** Mirrors BomDtos.Response. */
type BomWire = {
  id: number;
  code: string;
  productId: number;
  outputQuantity: number;
  status: BomStatus;
  notes: string | null;
  lines: Array<{
    id: number;
    componentProductId: number;
    quantityPer: number;
    childBomId: number | null;
    notes: string | null;
  }>;
};

function withProduct<T extends { productId: number }>(row: T, labels?: InventoryLabels) {
  const product = productLabel(labels, row.productId);
  return { ...row, productSku: product.sku, productName: product.name, uom: product.uom };
}

export function labelBom(bom: BomResponse, labels?: InventoryLabels): BomResponse {
  return {
    ...withProduct(bom, labels),
    components: bom.components.map((component) => withProduct(component, labels)),
  };
}

function toBom(raw: BomWire): BomResponse {
  return labelBom({
    id: raw.id,
    code: raw.code,
    name: raw.notes?.trim() || raw.code,
    productId: raw.productId,
    productSku: "",
    productName: "",
    productQty: raw.outputQuantity,
    uom: "",
    status: raw.status,
    components: (raw.lines ?? []).map((line) => ({
      id: line.id,
      productId: line.componentProductId,
      productSku: "",
      productName: "",
      qtyPerUnit: line.quantityPer,
      uom: "",
    })),
  });
}

function matchesText(parts: string[], search?: string): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) return true;
  return parts.join(" ").toLowerCase().includes(needle);
}

export function filterBoms(rows: BomResponse[], query: BomListQuery): BomResponse[] {
  return rows
    .filter((b) => query.includeRetired || b.status !== "ARCHIVED")
    .filter((b) => matchesText([b.code, b.name, b.productSku, b.productName], query.search))
    .sort((a, b) => a.code.localeCompare(b.code));
}

export const MrpService = {
  async getHubSummary(): Promise<MrpHubSummary> {
    const { data } = await http.get<MrpHubSummary>("/mrp/summary");
    return data;
  },

  async listBoms(query: BomListQuery = {}): Promise<BomResponse[]> {
    const { data } = await http.get<BomWire[]>(BOMS_URL, {
      params: query.productId != null ? { productId: query.productId } : undefined,
    });
    return filterBoms(data.map(toBom), query);
  },

  async getBom(id: number): Promise<BomResponse> {
    const { data } = await http.get<BomWire>(`${BOMS_URL}/${id}`);
    return toBom(data);
  },

  /** Creates the BOM as a draft; call activateBom to put it in use. */
  async createBom(request: CreateBomRequest): Promise<BomResponse> {
    const { data } = await http.post<BomWire>(BOMS_URL, request);
    return toBom(data);
  },

  async activateBom(id: number): Promise<BomResponse> {
    const { data } = await http.post<BomWire>(`${BOMS_URL}/${id}/activate`);
    return toBom(data);
  },

  /** Archives an active BOM, keeping its history. */
  async retireBom(id: number): Promise<BomResponse> {
    const { data } = await http.post<BomWire>(`${BOMS_URL}/${id}/archive`);
    return toBom(data);
  },

  async listFinishedProducts(): Promise<MrpFinishedProductList> {
    const { data } = await http.get<MrpFinishedProductList>("/mrp/finished-products");
    return data;
  },

  async planReplenishment(request: MrpReplenishmentPlanRequest): Promise<MrpReplenishmentPlan> {
    const { data } = await http.post<MrpReplenishmentPlan>("/mrp/replenishment/plan", request);
    return data;
  },
};
