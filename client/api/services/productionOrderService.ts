import { http } from "../http";

const base = "/production/orders";

export interface ProductionOrderLine {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  uomName: string;
  quantityPlanned: number;
  quantityProduced: number;
  salesOrderRef: string | null;
}

export interface ProductionOrder {
  id: number;
  legalEntityId: number;
  cycle: number;
  cycleLabel: string;
  clientId: number;
  observations: string | null;
  status: string;
  createdAt: string;
  openedAt: string | null;
  finalizedAt: string | null;
  cancelledAt: string | null;
  lines: ProductionOrderLine[];
}

export interface ProductionOrderWrite {
  legalEntityId: number;
  cycle: number;
  clientId: number;
  observations?: string | null;
}

export interface ProductionOrderLineWrite {
  productId: number;
  quantityPlanned: number;
  salesOrderRef?: string | null;
}

export const PRODUCTION_CYCLES = [
  { value: 1, label: "Ciclo 1" },
  { value: 2, label: "Ciclo 2" },
  { value: 3, label: "Ciclo 3" },
  { value: 4, label: "Ciclo 4" },
] as const;

export const PRODUCTION_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Borrador",
  CONFIRMED: "Confirmada",
  IN_PROGRESS: "En proceso",
  DONE: "Finalizada",
  CANCELLED: "Anulada",
};

export const ProductionOrderService = {
  list: async (legalEntityId?: number): Promise<ProductionOrder[]> => {
    const response = await http.get<ProductionOrder[]>(base, {
      params: legalEntityId != null ? { legalEntityId } : undefined,
    });
    return response.data.map(normalizeOrder);
  },

  get: async (id: number): Promise<ProductionOrder> => {
    const response = await http.get<ProductionOrder>(`${base}/${id}`);
    return normalizeOrder(response.data);
  },

  create: async (payload: ProductionOrderWrite): Promise<ProductionOrder> => {
    const response = await http.post<ProductionOrder>(base, payload);
    return normalizeOrder(response.data);
  },

  update: async (id: number, payload: ProductionOrderWrite): Promise<ProductionOrder> => {
    const response = await http.put<ProductionOrder>(`${base}/${id}`, payload);
    return normalizeOrder(response.data);
  },

  addLine: async (id: number, payload: ProductionOrderLineWrite): Promise<ProductionOrder> => {
    const response = await http.post<ProductionOrder>(`${base}/${id}/lines`, payload);
    return normalizeOrder(response.data);
  },

  rewriteLineQuantity: async (
    id: number,
    lineId: number,
    quantityPlanned: number,
  ): Promise<ProductionOrder> => {
    const response = await http.put<ProductionOrder>(`${base}/${id}/lines/${lineId}`, {
      quantityPlanned,
    });
    return normalizeOrder(response.data);
  },

  removeLine: async (id: number, lineId: number): Promise<ProductionOrder> => {
    const response = await http.post<ProductionOrder>(`${base}/${id}/lines/${lineId}/remove`);
    return normalizeOrder(response.data);
  },

  open: async (id: number): Promise<ProductionOrder> => {
    const response = await http.post<ProductionOrder>(`${base}/${id}/open`);
    return normalizeOrder(response.data);
  },

  finalize: async (id: number): Promise<ProductionOrder> => {
    const response = await http.post<ProductionOrder>(`${base}/${id}/finalize`);
    return normalizeOrder(response.data);
  },

  cancel: async (id: number): Promise<ProductionOrder> => {
    const response = await http.post<ProductionOrder>(`${base}/${id}/cancel`);
    return normalizeOrder(response.data);
  },
};

function normalizeOrder(raw: ProductionOrder): ProductionOrder {
  return {
    ...raw,
    lines: (raw.lines ?? []).map((line) => ({
      ...line,
      quantityPlanned: Number(line.quantityPlanned),
      quantityProduced: Number(line.quantityProduced),
    })),
  };
}
