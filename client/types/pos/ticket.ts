import type { PageResponse } from "@/types/pagination";

/** POS — contratos de /api/pos. */

export type PosPageResponse<T> = PageResponse<T>;

export type PosMoney = {
  amount: number;
  currency: string;
};

export type PosTicketStatus = "DRAFT" | "POSTED" | "PARTIALLY_RETURNED" | "RETURNED" | "VOIDED";
export type PosReturnStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";
export type PosReversalKind = "VOID" | "RETURN";

export type PosConfigResponse = {
  id: number;
  companyId: number;
  code: string;
  name: string;
  cashRegisterId: number;
  journalId: number;
  priceListId: number;
  currency: string;
  createdAt: string;
};

export type PosConfigCreateRequest = {
  companyId: number;
  code: string;
  name: string;
  cashRegisterId: number;
  journalId: number;
  priceListId: number;
  currency: string;
};

export type PosConfigUpdateRequest = Omit<PosConfigCreateRequest, "companyId" | "code">;

export type PosPriceListOption = {
  id: number;
  catalogPriceListId: number | null;
  code: string;
  name: string;
};

export type PosCatalogProduct = {
  id: number;
  name: string;
  sku: string | null;
  productType: string | null;
  barcode: string | null;
  price: number | null;
  currency: string | null;
  imageUrl: string | null;
  category: string | null;
};

export type PosCatalogPage = {
  content: PosCatalogProduct[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type PosPricedProduct = {
  id: number;
  name: string;
  price: number | null;
  currency: string | null;
  priceListId: number | null;
  source: string;
};

export type PosTaxRate = {
  id: number;
  name: string;
  kind: string;
  rate: number;
};

export type PosCartLineInput = {
  productId: number;
  quantity: number;
  taxRateId: number;
};

export type PosTicketPreviewRequest = {
  posConfigId: number;
  lines: PosCartLineInput[];
};

export type PosTicketAddPaymentRequest = {
  paymentMethodId: number;
  amount: number;
};

export type PosTicketCheckoutRequest = {
  posConfigId: number;
  cashSessionId: number | null;
  partnerId: number | null;
  lines: PosCartLineInput[];
  payments: PosTicketAddPaymentRequest[];
};

export type PosTicketOpenRequest = {
  posConfigId: number;
  cashSessionId: number | null;
  partnerId: number | null;
};

export type PosTicketAddLineRequest = PosCartLineInput & {
  productName?: string;
  unitPrice?: number;
};

export type PosTicketVoidRequest = {
  reason: string;
};

export type PosTicketLineView = {
  id: number | null;
  productId: number;
  productName: string;
  quantity: number;
  quantityReturned: number;
  unitPrice: PosMoney;
  taxRateId: number;
  taxRate: number;
  lineBase: PosMoney;
  lineTax: PosMoney;
  lineNet: PosMoney;
};

export type PosTicketPaymentView = {
  id: number;
  paymentMethodId: number;
  amount: PosMoney;
};

export type PosReversalDocumentView = {
  id: number;
  ticketId: number;
  returnId: number | null;
  kind: PosReversalKind;
  amount: PosMoney;
  reason: string;
  createdAt: string;
};

export type PosTicketResponse = {
  id: number | null;
  posConfigId: number;
  companyId: number;
  cashSessionId: number | null;
  partnerId: number | null;
  status: PosTicketStatus;
  subtotalBase: PosMoney;
  taxTotal: PosMoney;
  grandTotal: PosMoney;
  currency: string;
  openedAt: string;
  postedAt: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  lines: PosTicketLineView[];
  payments: PosTicketPaymentView[];
  reversals: PosReversalDocumentView[];
};

export type PosReturnCreateRequest = {
  ticketId: number;
  reason: string;
  lines: { ticketLineId: number; quantity: number }[];
};

export type PosReturnLineView = {
  id: number;
  ticketLineId: number;
  quantity: number;
  refundAmount: PosMoney;
};

export type PosReturnResponse = {
  id: number;
  ticketId: number;
  status: PosReturnStatus;
  reason: string;
  refundTotal: PosMoney;
  currency: string;
  createdAt: string;
  confirmedAt: string | null;
  lines: PosReturnLineView[];
};

export const POS_TICKET_STATUS_LABELS: Record<PosTicketStatus, string> = {
  DRAFT: "Borrador",
  POSTED: "Cobrado",
  PARTIALLY_RETURNED: "Devuelto en parte",
  RETURNED: "Devuelto",
  VOIDED: "Anulado",
};

export const POS_RETURN_STATUS_LABELS: Record<PosReturnStatus, string> = {
  DRAFT: "Borrador",
  CONFIRMED: "Confirmada",
  CANCELLED: "Cancelada",
};

export const POS_REVERSAL_KIND_LABELS: Record<PosReversalKind, string> = {
  VOID: "Anulación",
  RETURN: "Devolución",
};

export const POS_RETURNABLE_STATUSES: readonly PosTicketStatus[] = ["POSTED", "PARTIALLY_RETURNED"];
