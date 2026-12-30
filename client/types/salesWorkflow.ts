import type { SaleDiscountKind } from "./salesCommercial";

export interface SalesProductOption {
  id: number;
  sku: string | null;
  name: string;
  price: number | null;
  currency: string | null;
}

export interface SalesTaxRate {
  id: number;
  name: string;
  kind: string;
  rate: number;
}

export interface SalesPromotion {
  id: number;
  code: string;
  name: string;
  startsAt: string | null;
  endsAt: string | null;
}

export interface SaleDiscountInput {
  kind: SaleDiscountKind | null;
  value: number | null;
}

export interface SaleOrderCreateInput {
  partnerId: number;
  validUntil: string | null;
  invoicingPolicy: string | null;
  notes: string | null;
}

export interface SaleOrderUpdateInput {
  validUntil?: string;
  invoicingPolicy?: string;
  notes?: string;
  sellerId?: number;
}

export interface SaleOrderLineInput {
  productId: number;
  quantity: number;
  promotionId: number | null;
  lineDiscountKind: SaleDiscountKind | null;
  lineDiscountValue: number | null;
  taxRateId: number | null;
}

export type SaleApprovalKind = "CREDIT_LIMIT" | "DISCOUNT";

export const SALE_APPROVAL_LABELS: Record<SaleApprovalKind, string> = {
  CREDIT_LIMIT: "Límite de crédito",
  DISCOUNT: "Descuento",
};

export interface SaleApproval {
  id: number;
  kind: SaleApprovalKind;
  approvedValue: number;
  approvedBy: string;
  approvedAt: string;
  reason: string;
}

export interface SaleApprovalStatus {
  credit: {
    currency: string;
    creditLimit: number | null;
    outstanding: number | null;
    exposure: number | null;
    exceeded: boolean;
    approved: boolean;
  };
  discount: {
    discountPercent: number;
    maxPercent: number;
    exceeded: boolean;
    approved: boolean;
  };
  canApprove: boolean;
  approvals: SaleApproval[];
}

export interface SaleDiscountLimit {
  role: string;
  maxPercent: number;
}

export interface SaleDelivery {
  id: number;
  deliveredAt: string;
  deliveredBy: string;
  notes: string | null;
  lines: { lineId: number; productName: string; quantity: number }[];
}

export interface SaleDeliveryInput {
  notes: string | null;
  lines: { lineId: number; quantity: number }[];
}

export interface SalesTemplate {
  id: number;
  name: string;
  currency: string;
  invoicingPolicy: string;
  notes: string | null;
  createdAt: string;
  lines: { productId: number; productName: string; quantity: number }[];
}

export interface SalesTargetInput {
  sellerId: number;
  periodStart: string;
  periodEnd: string;
  targetAmount: number;
}

export interface SalesTarget extends SalesTargetInput {
  id: number;
  currency: string;
  achievedAmount: number;
  orderCount: number;
  progressPercent: number | null;
}

export interface ProductWarrantyInput {
  productId: number;
  durationMonths: number;
  terms: string | null;
}

export interface ProductWarranty extends ProductWarrantyInput {
  id: number;
  productName: string;
}

export type WarrantyClaimStatus = "OPEN" | "APPROVED" | "REJECTED" | "RESOLVED";

export const WARRANTY_CLAIM_LABELS: Record<WarrantyClaimStatus, string> = {
  OPEN: "Abierto",
  APPROVED: "Aprobado",
  REJECTED: "Rechazado",
  RESOLVED: "Resuelto",
};

export const WARRANTY_CLAIM_BADGE: Record<
  WarrantyClaimStatus,
  "info" | "warning" | "danger" | "success"
> = {
  OPEN: "info",
  APPROVED: "warning",
  REJECTED: "danger",
  RESOLVED: "success",
};

export interface WarrantyClaimInput {
  saleOrderId: number;
  lineId: number;
  quantity: number;
  issue: string;
}

export interface WarrantyClaim {
  id: number;
  saleOrderId: number;
  saleOrderLineId: number;
  partnerId: number;
  productId: number;
  productName: string;
  quantity: number;
  issue: string;
  coverageUntil: string;
  status: WarrantyClaimStatus;
  resolution: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export type WarrantyClaimAction = "approve" | "reject" | "resolve";

const PERCENT_BASE = 100;

/** The backend reads PERCENT values up to 1 as a ratio, so the form always sends a ratio. */
export function toDiscountValue(kind: SaleDiscountKind, value: number): number {
  return kind === "PERCENT" ? value / PERCENT_BASE : value;
}

export function fromDiscountValue(kind: string | null, value: number | null): number | null {
  if (value === null) return null;
  return kind === "PERCENT" && value <= 1 ? Number((value * PERCENT_BASE).toFixed(4)) : value;
}

export function formatPercent(value: number | null): string {
  return value === null ? "—" : `${value}%`;
}
