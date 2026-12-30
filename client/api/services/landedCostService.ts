import { http } from "../http";
import type { OrderStatus } from "@/types/inventory/orders";
import type { BadgeSemantic } from "@/types/inventory/procurement";
import type { MoneyValue } from "@/types/inventory/procurementDocuments";

const BASE = "/procurement/landed-costs";

export const LANDED_COSTS_KEY = ["landed-costs"] as const;
export const LANDED_COST_ORDER_STATUSES: readonly OrderStatus[] = ["PARCIAL", "COMPLETO"];
export const LANDED_COST_LIMITS = { reference: 80, description: 160 } as const;

export type LandedCostStatus = "DRAFT" | "APPLIED" | "CANCELLED";
export type LandedCostAction = "apply" | "cancel";

export const LANDED_COST_STATUS: Record<LandedCostStatus, { label: string; badge: BadgeSemantic }> = {
  DRAFT: { label: "Borrador", badge: "neutral" },
  APPLIED: { label: "Aplicado", badge: "success" },
  CANCELLED: { label: "Anulado", badge: "danger" },
};

export type LandedCostOption = { value: string; label: string };
export type LandedCostOptions = { kinds: LandedCostOption[]; methods: LandedCostOption[] };

export type LandedCostAllocation = {
  productId: number;
  productName: string;
  receivedQuantity: number;
  receivedValue: MoneyValue;
  allocated: MoneyValue;
  landedUnitCost: MoneyValue;
  capitalized: MoneyValue | null;
  averageBefore: MoneyValue | null;
  averageAfter: MoneyValue | null;
};

export type LandedCost = {
  id: number;
  purchaseOrderId: number;
  supplierName: string | null;
  reference: string | null;
  costDate: string;
  allocationMethod: string;
  allocationMethodLabel: string;
  status: LandedCostStatus;
  total: MoneyValue;
  capitalized: MoneyValue;
  appliedAt: string | null;
  charges: { id: number; kind: string; kindLabel: string; description: string | null; amount: MoneyValue }[];
  allocations: LandedCostAllocation[];
};

export type CreateLandedCostPayload = {
  purchaseOrderId: number;
  reference: string | null;
  costDate: string;
  allocationMethod: string;
  charges: { kind: string; description: string | null; amount: MoneyValue }[];
};

export const LandedCostService = {
  async list(): Promise<LandedCost[]> {
    return (await http.get<LandedCost[]>(BASE)).data;
  },
  async options(): Promise<LandedCostOptions> {
    return (await http.get<LandedCostOptions>(`${BASE}/options`)).data;
  },
  async create(payload: CreateLandedCostPayload): Promise<LandedCost> {
    return (await http.post<LandedCost>(BASE, payload)).data;
  },
  async run(action: LandedCostAction, id: number): Promise<LandedCost> {
    return (await http.post<LandedCost>(`${BASE}/${id}/${action}`)).data;
  },
};
