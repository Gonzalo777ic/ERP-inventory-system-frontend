import { Supplier } from "./masters";
import { Product } from "./products";

export type QuotationStatus =
  | "BORRADOR"
  | "ENVIADO"
  | "RESPONDIDO"
  | "APROBADO"
  | "CONVERTIDO"
  | "RECHAZADO"
  | "CANCELADO";

export const CONVERTIBLE_QUOTATION_STATUSES: readonly QuotationStatus[] = [
    "RESPONDIDO",
    "APROBADO",
];

export const REJECTABLE_QUOTATION_STATUSES: readonly QuotationStatus[] = [
    "ENVIADO",
    "RESPONDIDO",
];

export type QuotationDetail = {
    id: number;

    product?: Product | null; 

    productName: string; 
    quantity: number;
    quotedPrice: number;
    skuSuggestion?: string;
    leadTimeDays?: number | null;
    promisedDeliveryDate?: string | null;
};

export type Quotation = {
    id: number;
    supplier: Supplier;
    requirementId?: number | null;
    requestDate: string;
    expirationDate?: string;
    status: QuotationStatus;
    totalEstimated: number;
    currency?: string;
    notes?: string;
    details: QuotationDetail[];
};


export type QuotationDetailPayload = {
    productId?: number | null;
    productName: string;
    quantity: number;
    quotedPrice: number;
    skuSuggestion?: string;
    leadTimeDays?: number | null;
    promisedDeliveryDate?: string | null;
};

/** Result of converting a quotation into a purchase order. */
export type QuotationConversion = {
    quotationId: number;
    purchaseOrderId: number;
    quotationStatus: QuotationStatus;
};

export type QuotationPayload = {
    supplierId: number;
    requirementId?: number | null;
    requestDate: string;
    expirationDate?: string;
    status: QuotationStatus;
    notes?: string;
    details: QuotationDetailPayload[];
};