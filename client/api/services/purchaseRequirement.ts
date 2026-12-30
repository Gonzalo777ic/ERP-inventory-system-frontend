import { http } from "../http";

const base = "/v1/purchasing";

export interface BusinessUnit {
  id: number;
  legalEntityId: number;
  code: string;
  name: string;
}

export interface RequirementSummary {
  id: number;
  legalEntityId: number;
  businessUnitId: number;
  businessUnitName: string;
  requester: string;
  description: string;
  status: string;
  statusLabel: string;
  requestedAt: string;
  linkedOrders: number;
  linkedQuotations: number;
  lines?: RequirementLine[];
}

export interface RequirementLinePayload {
  productId: number;
  quantity: number;
  reorderRuleId?: number | null;
}

export interface RequirementLine extends RequirementLinePayload {
  id: number;
}

export interface RequirementOrderLink {
  id: number;
  purchaseOrderId: number;
  status: string;
  linkedAt: string;
  linkedBy: string;
}

export interface RequirementQuotationLink {
  id: number;
  supplierId: number;
  supplierName: string;
  status: string;
  totalEstimated: string;
  currency: string;
}

export interface RequirementDetail {
  summary: RequirementSummary;
  openedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  orders: RequirementOrderLink[];
  quotations: RequirementQuotationLink[];
}

export { readApiError as readRequirementError } from "@/lib/apiError";

export const BusinessUnitService = {
  list: async (legalEntityId: number): Promise<BusinessUnit[]> => {
    const response = await http.get<BusinessUnit[]>(`${base}/business-units`, { params: { legalEntityId } });
    return response.data;
  },
  open: async (legalEntityId: number, code: string, name: string): Promise<void> => {
    await http.post(`${base}/business-units`, { legalEntityId, code, name });
  },
  retire: async (id: number): Promise<void> => {
    await http.post(`${base}/business-units/${id}/retire`);
  },
};

export const PurchaseRequirementService = {
  list: async (legalEntityId: number): Promise<RequirementSummary[]> => {
    const response = await http.get<RequirementSummary[]>(`${base}/requirements`, { params: { legalEntityId } });
    return response.data;
  },
  detail: async (id: number): Promise<RequirementDetail> => {
    const response = await http.get<RequirementDetail>(`${base}/requirements/${id}`);
    return response.data;
  },
  draft: async (
    legalEntityId: number,
    businessUnitId: number,
    description: string,
    lines?: RequirementLinePayload[],
  ): Promise<RequirementSummary> => {
    const response = await http.post<RequirementSummary>(`${base}/requirements`, {
      legalEntityId,
      businessUnitId,
      description,
      lines,
    });
    return response.data;
  },
  open: async (id: number): Promise<void> => {
    await http.post(`${base}/requirements/${id}/open`);
  },
  cancel: async (id: number, reason: string): Promise<void> => {
    await http.post(`${base}/requirements/${id}/cancel`, { reason });
  },
  linkOrder: async (id: number, purchaseOrderId: number): Promise<void> => {
    await http.post(`${base}/requirements/${id}/orders`, { purchaseOrderId });
  },
  detachOrder: async (id: number, purchaseOrderId: number): Promise<void> => {
    await http.post(`${base}/requirements/${id}/orders/${purchaseOrderId}/detach`);
  },
};
