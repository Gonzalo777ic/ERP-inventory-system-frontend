import type { OrderStatus } from "./orders";
import type { QuotationStatus } from "./quotations";

/** Document currency for purchase displays (policy of context). */
export const PROCUREMENT_CURRENCY = "PEN" as const;

export type BadgeSemantic =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "secondary"
  | "default";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  BORRADOR: "Borrador",
  PENDIENTE_APROBACION: "Pendiente de aprobación",
  PENDIENTE: "Enviado",
  CONFIRMADO: "Confirmado",
  PARCIAL: "Recepción parcial",
  RECHAZADO: "Rechazado",
  COMPLETO: "Recibido",
  CANCELADO: "Cancelado",
};

export const ORDER_STATUS_BADGE: Record<OrderStatus, BadgeSemantic> = {
  BORRADOR: "neutral",
  PENDIENTE_APROBACION: "warning",
  PENDIENTE: "info",
  CONFIRMADO: "warning",
  PARCIAL: "info",
  RECHAZADO: "danger",
  COMPLETO: "success",
  CANCELADO: "secondary",
};

export const QUOTATION_STATUS_LABELS: Record<QuotationStatus, string> = {
  BORRADOR: "Borrador",
  ENVIADO: "Enviado",
  RESPONDIDO: "Respondido",
  APROBADO: "Aprobado",
  CONVERTIDO: "Convertido a OC",
  RECHAZADO: "Rechazado",
  CANCELADO: "Cancelado",
};

export const QUOTATION_STATUS_BADGE: Record<QuotationStatus, BadgeSemantic> = {
  BORRADOR: "neutral",
  ENVIADO: "info",
  RESPONDIDO: "warning",
  APROBADO: "success",
  CONVERTIDO: "success",
  RECHAZADO: "danger",
  CANCELADO: "secondary",
};

export const OPEN_QUOTATION_STATUSES: readonly QuotationStatus[] = [
  "BORRADOR",
  "ENVIADO",
  "RESPONDIDO",
  "APROBADO",
];

export const OPEN_ORDER_STATUSES: readonly OrderStatus[] = [
  "BORRADOR",
  "PENDIENTE_APROBACION",
  "PENDIENTE",
  "CONFIRMADO",
  "PARCIAL",
];

export const RECEIVABLE_ORDER_STATUSES: readonly OrderStatus[] = ["CONFIRMADO", "PARCIAL"];

export const CLOSED_ORDER_STATUSES: readonly OrderStatus[] = [
  "COMPLETO",
  "CANCELADO",
  "RECHAZADO",
];

export type ProcurementPipelineCounts = {
  rfqOpen: number;
  ordersOpen: number;
  toReceive: number;
  closed: number;
};

export function formatProcurementMoney(amount: number): string {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: PROCUREMENT_CURRENCY,
    minimumFractionDigits: 2,
  }).format(amount);
}
