import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";

export type SalesCommissionStatus = "ACCRUED" | "CANCELLED";

export interface CommissionRule {
  id: number;
  code: string;
  name: string;
  /** Fracción decimal: 0.05 equivale a 5 %. */
  percentRate: number;
  description: string | null;
}

export interface CommissionRuleRequest {
  code: string;
  name: string;
  percentRate: number;
  description: string | null;
}

export interface SalesCommission {
  id: number;
  saleId: number | null;
  saleOrderId: number | null;
  sellerId: number;
  commissionRuleId: number;
  ruleCode: string;
  percentRate: number;
  baseAmount: number;
  commissionAmount: number;
  currency: string;
  status: SalesCommissionStatus;
  accruedAt: string;
  cancelledAt: string | null;
}

/** El backend aplica un solo filtro por consulta. Sin filtro devuelve todas. */
export type CommissionFilter =
  | { sellerId: number }
  | { saleId: number }
  | { saleOrderId: number }
  | Record<string, never>;

const commissionsUrl = (suffix = "") => `${storeApiBase()}/sales/commissions${suffix}`;

export const CommissionService = {
  list: async (filter: CommissionFilter = {}): Promise<SalesCommission[]> => {
    const response = await httpStore.get<SalesCommission[]>(commissionsUrl(), { params: filter });
    return response.data;
  },

  cancel: async (id: number): Promise<SalesCommission> => {
    const response = await httpStore.post<SalesCommission>(commissionsUrl(`/${id}/cancel`));
    return response.data;
  },

  listRules: async (): Promise<CommissionRule[]> => {
    const response = await httpStore.get<CommissionRule[]>(commissionsUrl("/rules"));
    return response.data;
  },

  createRule: async (request: CommissionRuleRequest): Promise<CommissionRule> => {
    const response = await httpStore.post<CommissionRule>(commissionsUrl("/rules"), request);
    return response.data;
  },

  updateRule: async (id: number, request: CommissionRuleRequest): Promise<CommissionRule> => {
    const response = await httpStore.put<CommissionRule>(commissionsUrl(`/rules/${id}`), request);
    return response.data;
  },

  retireRule: async (id: number): Promise<void> => {
    await httpStore.post(commissionsUrl(`/rules/${id}/retire`));
  },
};
