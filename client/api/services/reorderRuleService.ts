import { http } from "../http";
import type {
  CreateReorderRulePayload,
  ReorderBounds,
  ReorderRule,
  ReplenishmentSuggestion,
} from "@/types/inventory/procurementDocuments";

const base = "/inventory/reorder-rules";

export const ReorderRuleService = {
  listByWarehouse: async (warehouseId: number): Promise<ReorderRule[]> =>
    (await http.get<ReorderRule[]>(base, { params: { warehouseId } })).data,
  get: async (id: number): Promise<ReorderRule> => (await http.get<ReorderRule>(`${base}/${id}`)).data,
  suggestions: async (warehouseId: number): Promise<ReplenishmentSuggestion[]> =>
    (await http.get<ReplenishmentSuggestion[]>(`${base}/suggestions`, { params: { warehouseId } })).data,
  create: async (payload: CreateReorderRulePayload): Promise<ReorderRule> =>
    (await http.post<ReorderRule>(base, payload)).data,
  update: async (id: number, payload: ReorderBounds): Promise<ReorderRule> =>
    (await http.put<ReorderRule>(`${base}/${id}`, payload)).data,
  retire: async (id: number): Promise<void> => {
    await http.delete(`${base}/${id}`);
  },
};
