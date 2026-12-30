/**
 * Commercial sales DTOs aligned with com.valeerp.sales.SaleOrderResponse.
 * A quotation and its order are the same document at different statuses.
 */

export type SaleOrderStatus = "DRAFT" | "CONFIRMED" | "CANCELLED" | "EXPIRED";

export type SaleDiscountKind = "PERCENT" | "FIXED_AMOUNT";

export const SALE_DISCOUNT_KIND_LABELS: Record<SaleDiscountKind, string> = {
  PERCENT: "Porcentaje",
  FIXED_AMOUNT: "Monto fijo",
};

/** Cancelled documents were drafts; expired quotations are returned within DRAFT. */
export const SALE_QUOTATION_STATUSES: readonly SaleOrderStatus[] = ["DRAFT", "CANCELLED"];
export const SALE_CONFIRMED_ORDER_STATUS: SaleOrderStatus = "CONFIRMED";

export type SaleOrderLineDto = {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineGross: number;
  lineDiscount: number;
  globalDiscountShare: number;
  baseAmount: number;
  taxAmount: number;
  lineTotal: number;
  taxRateId: number | null;
  taxRate: number | null;
  promotionId: number | null;
  promotionKind: string | null;
  explicitDiscountKind: string | null;
  explicitDiscountValue: number | null;
  unitCost: number | null;
  marginAmount: number | null;
  marginPercent: number | null;
  deliveredQuantity: number;
  pendingQuantity: number;
};

export type SaleOrderDocumentDto = {
  id: number;
  saleOrderId: number;
  series: string;
  number: string;
  fullNumber: string;
  issuedAt: string;
  totalAmount: number;
  currency: string;
  invoicingPolicy: string;
};

export type SaleOrderDto = {
  id: number;
  partnerId: number;
  opportunityId: number | null;
  status: SaleOrderStatus;
  invoicingPolicy: string;
  currency: string;
  validUntil: string;
  subtotalAmount: number;
  discountAmount: number;
  globalDiscountAmount: number;
  baseAmount: number;
  taxAmount: number;
  totalAmount: number;
  globalDiscountKind: string | null;
  globalDiscountValue: number | null;
  sellerId: number | null;
  salesTeamId: number | null;
  territoryId: number | null;
  commissionRuleId: number | null;
  notes: string | null;
  createdAt: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
  lines: SaleOrderLineDto[];
  commercialDocument: SaleOrderDocumentDto | null;
  expiredAt: string | null;
  marginAmount: number | null;
  marginPercent: number | null;
  manualDiscountPercent: number;
  saleId: number | null;
};

export type SaleOrderView = SaleOrderDto & {
  partnerName: string | null;
};

export function saleOrderReference(order: SaleOrderDto): string {
  return order.commercialDocument?.fullNumber ?? `#${order.id}`;
}

export const SALE_ORDER_STATUS_LABELS: Record<SaleOrderStatus, string> = {
  DRAFT: "Borrador",
  CONFIRMED: "Confirmado",
  CANCELLED: "Cancelado",
  EXPIRED: "Vencida",
};

export const SALE_ORDER_STATUS_BADGE: Record<
  SaleOrderStatus,
  "neutral" | "info" | "danger" | "warning"
> = {
  DRAFT: "neutral",
  CONFIRMED: "info",
  CANCELLED: "danger",
  EXPIRED: "warning",
};
