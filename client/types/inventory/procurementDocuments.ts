import type { OrderStatus } from "./orders";
import { PROCUREMENT_CURRENCY, type BadgeSemantic } from "./procurement";

export type MoneyValue = { amount: number; currency: string };

export const MONEY_STEP = "0.01";
export const MIN_LINE_QUANTITY = 1;

export function toMoney(amount: number | string, currency: string = PROCUREMENT_CURRENCY): MoneyValue {
  return { amount: Number(amount), currency };
}

export function formatMoney(value: MoneyValue | null | undefined): string {
  if (!value) return "—";
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: value.currency || PROCUREMENT_CURRENCY,
    minimumFractionDigits: 2,
  }).format(Number(value.amount));
}

export function formatIsoDate(value: string | null | undefined): string {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isPositiveInteger(value: string): boolean {
  const parsed = Number(value);
  return value.trim() !== "" && Number.isInteger(parsed) && parsed >= MIN_LINE_QUANTITY;
}

export function isNonNegativeAmount(value: string): boolean {
  const parsed = Number(value);
  return value.trim() !== "" && Number.isFinite(parsed) && parsed >= 0;
}

type StatusView = { label: string; badge: BadgeSemantic };

/* Facturas de proveedor */

export type VendorBillStatus = "BORRADOR" | "CONTABILIZADA" | "PAGADA" | "ANULADA";
export type VendorBillAction = "post" | "pay" | "cancel";

export const VENDOR_BILL_STATUS: Record<VendorBillStatus, StatusView> = {
  BORRADOR: { label: "Borrador", badge: "neutral" },
  CONTABILIZADA: { label: "Contabilizada", badge: "info" },
  PAGADA: { label: "Pagada", badge: "success" },
  ANULADA: { label: "Anulada", badge: "danger" },
};

export const VENDOR_BILL_ACTIONS: Record<VendorBillStatus, VendorBillAction[]> = {
  BORRADOR: ["post", "cancel"],
  CONTABILIZADA: ["pay", "cancel"],
  PAGADA: [],
  ANULADA: [],
};

export const VENDOR_BILL_LIMITS = { documentNumber: 60, description: 200 } as const;

export type VendorBillLine = {
  id: number;
  productId: number | null;
  description: string;
  quantity: number;
  unitPrice: MoneyValue;
  lineTotal: MoneyValue;
};

export type VendorBill = {
  id: number;
  supplierId: number;
  purchaseOrderId: number | null;
  documentNumber: string;
  billDate: string;
  status: VendorBillStatus;
  untaxedAmount: MoneyValue;
  taxAmount: MoneyValue;
  totalAmount: MoneyValue;
  accountingStubRef: string | null;
  lines: VendorBillLine[];
  taxRateId: number | null;
  taxRateName: string | null;
  taxRate: number | null;
  paymentMethodId?: number | null;
  paymentReference?: string | null;
  dueDate?: string | null;
};

export type PayVendorBillPayload = { paymentMethodId: number; reference: string | null };

export type VendorBillTaxRate = { id: number; name: string; kind: string; rate: number };

const PERCENT = 100;

export function formatTaxRate(name: string | null, rate: number | null): string {
  if (rate == null) return name ?? "—";
  const percent = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 }).format(Number(rate) * PERCENT);
  return `${name ?? "Impuesto"} (${percent}%)`;
}

export type CreateVendorBillPayload = {
  supplierId: number;
  purchaseOrderId: number | null;
  documentNumber: string;
  billDate: string;
  dueDate: string | null;
  taxRateId: number;
  lines: Array<{ productId: number | null; description: string; quantity: number; unitPrice: MoneyValue }>;
};

/* Devoluciones a proveedor */

export type VendorReturnStatus = "BORRADOR" | "CONFIRMADA" | "ANULADA";
export type VendorReturnAction = "confirm" | "cancel";

export const VENDOR_RETURN_STATUS: Record<VendorReturnStatus, StatusView> = {
  BORRADOR: { label: "Borrador", badge: "neutral" },
  CONFIRMADA: { label: "Confirmada", badge: "success" },
  ANULADA: { label: "Anulada", badge: "danger" },
};

export const VENDOR_RETURN_ACTIONS: Record<VendorReturnStatus, VendorReturnAction[]> = {
  BORRADOR: ["confirm", "cancel"],
  CONFIRMADA: ["cancel"],
  ANULADA: [],
};

export const RETURNABLE_ORDER_STATUSES: readonly OrderStatus[] = ["CONFIRMADO", "PARCIAL", "COMPLETO"];
export const VENDOR_RETURN_REASON_MAX = 255;

export type VendorReturnLine = {
  id: number;
  productId: number;
  lotId: number;
  quantity: number;
  unitCost: MoneyValue;
};

export type VendorReturn = {
  id: number;
  purchaseOrderId: number;
  supplierId: number;
  returnDate: string;
  status: VendorReturnStatus;
  totalAmount: MoneyValue;
  reason: string | null;
  lines: VendorReturnLine[];
};

export type CreateVendorReturnPayload = {
  purchaseOrderId: number;
  returnDate: string | null;
  reason: string | null;
  lines: Array<{ productId: number; lotId: number; quantity: number; unitCost: MoneyValue }>;
};

export type StockLot = {
  id: number;
  productId: number;
  warehouseId: number;
  lotNumber: string | null;
  serialNumber: string | null;
  quantity: number | null;
  availableQuantity: number | null;
  unitCost: MoneyValue | null;
};

/* Acuerdos marco */

export type FrameworkAgreementStatus = "DRAFT" | "ACTIVE" | "CLOSED";
export type FrameworkAgreementAction = "activate" | "close" | "retire";

export const FRAMEWORK_AGREEMENT_STATUS: Record<FrameworkAgreementStatus, StatusView> = {
  DRAFT: { label: "Borrador", badge: "neutral" },
  ACTIVE: { label: "Activo", badge: "success" },
  CLOSED: { label: "Cerrado", badge: "warning" },
};

export const FRAMEWORK_AGREEMENT_ACTIONS: Record<FrameworkAgreementStatus, FrameworkAgreementAction[]> = {
  DRAFT: ["activate", "retire"],
  ACTIVE: ["close", "retire"],
  CLOSED: ["activate", "retire"],
};

export const FRAMEWORK_AGREEMENT_LIMITS = { code: 64, notes: 500 } as const;

export type FrameworkAgreementLine = {
  id: number;
  productId: number;
  unitPrice: MoneyValue;
  priceValidFrom: string;
  priceValidTo: string;
};

export type FrameworkAgreement = {
  id: number;
  code: string;
  supplierId: number;
  validFrom: string;
  validTo: string;
  status: FrameworkAgreementStatus;
  notes: string | null;
  lines: FrameworkAgreementLine[];
};

export type CreateFrameworkAgreementPayload = {
  code: string;
  supplierId: number;
  validFrom: string;
  validTo: string;
  notes: string | null;
  lines: Array<{ productId: number; unitPrice: MoneyValue; priceValidFrom: string | null; priceValidTo: string | null }>;
};

export type AgreementPrice = {
  agreementId: number;
  agreementCode: string;
  productId: number;
  onDate: string;
  unitPrice: MoneyValue;
};

/* Reglas de reabastecimiento */

export type ReorderRule = {
  id: number;
  productId: number;
  warehouseId: number;
  minQuantity: number;
  maxQuantity: number;
};

export type ReorderBounds = { minQuantity: number; maxQuantity: number };

export type CreateReorderRulePayload = ReorderBounds & { productId: number; warehouseId: number };

export type ReplenishmentSuggestion = {
  ruleId: number;
  productId: number;
  warehouseId: number;
  onHand: number;
  minQuantity: number;
  maxQuantity: number;
  suggestedQuantity: number;
  requirementId: number | null;
};

export function isNonNegativeInteger(value: string): boolean {
  const parsed = Number(value);
  return value.trim() !== "" && Number.isInteger(parsed) && parsed >= 0;
}
