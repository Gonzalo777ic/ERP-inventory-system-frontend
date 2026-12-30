import type { OrderStatus } from "./orders";
import type { BadgeSemantic } from "./procurement";
import { formatMoney, type MoneyValue } from "./procurementDocuments";

const PERCENT_FORMAT = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });
const SIGNED_PERCENT_FORMAT = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2, signDisplay: "exceptZero" });
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short" });

export function formatPercent(value: number | null | undefined): string {
  return value == null ? "—" : `${PERCENT_FORMAT.format(value)} %`;
}

export function formatVariation(value: number | null | undefined): string {
  return value == null ? "—" : `${SIGNED_PERCENT_FORMAT.format(value)} %`;
}

export function formatMoneyList(values: MoneyValue[] | null | undefined): string {
  return values && values.length > 0 ? values.map(formatMoney).join(" · ") : "—";
}

export function formatDateTime(value: string): string {
  return DATE_TIME_FORMAT.format(new Date(value));
}

/* Conciliación de tres vías */

export type MatchStatus = "MATCHED" | "MISMATCHED" | "NOT_LINKED";
export type MatchIssue =
  | "NOT_IN_ORDER"
  | "NO_PRODUCT"
  | "BILLED_OVER_RECEIVED"
  | "BILLED_OVER_ORDERED"
  | "PRICE_DIFFERENCE"
  | "CURRENCY_MISMATCH";

export const MATCH_STATUS: Record<MatchStatus, { label: string; badge: BadgeSemantic }> = {
  MATCHED: { label: "Conciliada", badge: "success" },
  MISMATCHED: { label: "Con diferencias", badge: "warning" },
  NOT_LINKED: { label: "Sin orden vinculada", badge: "neutral" },
};

export const MATCH_ISSUE_LABELS: Record<MatchIssue, string> = {
  NOT_IN_ORDER: "Producto fuera de la orden",
  NO_PRODUCT: "Línea sin producto",
  BILLED_OVER_RECEIVED: "Factura más de lo recibido",
  BILLED_OVER_ORDERED: "Factura más de lo pedido",
  PRICE_DIFFERENCE: "Precio distinto",
  CURRENCY_MISMATCH: "Moneda distinta",
};

export type MatchLine = {
  productId: number | null;
  description: string;
  orderedQuantity: number;
  receivedQuantity: number;
  billedQuantity: number;
  previouslyBilledQuantity: number;
  quantityDifference: number;
  orderedPrice: MoneyValue | null;
  billedPrice: MoneyValue | null;
  priceDifference: MoneyValue | null;
  priceDifferencePercent: number | null;
  issues: MatchIssue[];
};

export type ThreeWayMatch = {
  billId: number;
  purchaseOrderId: number | null;
  status: MatchStatus;
  issueCount: number;
  billedAmount: MoneyValue;
  expectedAmount: MoneyValue | null;
  amountDifference: MoneyValue | null;
  lines: MatchLine[];
};

/* Aprobaciones */

export type ApproverRole = "ROLE_COMPRAS" | "ROLE_ADMIN";

export type ApprovalLevel = {
  id: number;
  name: string;
  threshold: MoneyValue;
  approverRole: ApproverRole;
  approverRoleLabel: string;
};

export type ApprovalLevelPayload = { name: string; threshold: MoneyValue; approverRole: ApproverRole };

export type PendingApproval = {
  orderId: number;
  supplierId: number;
  supplierName: string;
  orderDate: string;
  deliveryDate: string;
  total: MoneyValue;
  levelName: string | null;
  approverRoleLabel: string | null;
  canDecide: boolean;
};

export type ApprovalOutcome = "APPROVED" | "REJECTED";

export const APPROVAL_OUTCOME: Record<ApprovalOutcome, { label: string; badge: BadgeSemantic }> = {
  APPROVED: { label: "Aprobada", badge: "success" },
  REJECTED: { label: "Rechazada", badge: "danger" },
};

export type ApprovalDecision = {
  id: number;
  orderId: number;
  levelName: string | null;
  outcome: ApprovalOutcome;
  orderTotal: MoneyValue;
  decidedBy: string;
  decidedAt: string;
};

export type ApprovalInbox = {
  pending: PendingApproval[];
  levels: ApprovalLevel[];
  roles: { role: ApproverRole; label: string }[];
  recentDecisions: ApprovalDecision[];
  canManageLevels: boolean;
};

export const APPROVAL_LEVEL_NAME_MAX = 80;

/* Ficha de proveedor */

export type SupplierKpis = {
  evaluatedOrders: number;
  onTimeLines: number;
  lateLines: number;
  onTimePercent: number | null;
  orderedQuantity: number;
  receivedQuantity: number;
  fulfillmentPercent: number | null;
  returnCount: number;
  returnedQuantity: number;
  returnPercent: number | null;
  returnedAmount: MoneyValue[];
};

export type SupplierHistoryEntry = {
  orderId: number;
  orderDate: string;
  deliveryDate: string;
  status: OrderStatus;
  total: MoneyValue;
  lineCount: number;
};

export type SupplierDocumentType = "BILL" | "RETURN" | "AGREEMENT";

export type SupplierDocument = {
  type: SupplierDocumentType;
  id: number;
  reference: string | null;
  date: string | null;
  status: string;
  amount: MoneyValue | null;
};

export type SupplierFilePayload = {
  kind: string;
  title: string;
  reference: string | null;
  issuedOn: string | null;
  expiresOn: string | null;
  url: string | null;
};

export type SupplierFile = SupplierFilePayload & { id: number; kindLabel: string; expired: boolean };

export const SUPPLIER_FILE_LIMITS = { title: 120, reference: 80, url: 500 } as const;

export type SupplierProfile = {
  supplier: {
    id: number;
    name: string;
    taxId: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    contactName: string | null;
    standing: string | null;
    currencyCode: string | null;
  };
  balance: {
    outstanding: MoneyValue[];
    draftBills: MoneyValue[];
    paid: MoneyValue[];
    purchased: MoneyValue[];
    outstandingBills: number;
  };
  kpis: SupplierKpis;
  history: SupplierHistoryEntry[];
  documents: SupplierDocument[];
  files: SupplierFile[];
  fileKinds: { kind: string; label: string }[];
  canRepeatLastPurchase: boolean;
};

/* Reporte de compras */

export type ReportGrouping = "SUPPLIER" | "CATEGORY" | "PERIOD";

export const REPORT_GROUPINGS: { value: ReportGrouping; label: string }[] = [
  { value: "SUPPLIER", label: "Proveedor" },
  { value: "CATEGORY", label: "Categoría" },
  { value: "PERIOD", label: "Periodo" },
];

export type PurchaseReportFilter = {
  from: string;
  to: string;
  supplierId: number | null;
  categoryId: number | null;
  grouping: ReportGrouping;
};

export type PurchaseReport = {
  from: string | null;
  to: string | null;
  grouping: ReportGrouping;
  orderCount: number;
  quantity: number;
  totals: MoneyValue[];
  groups: { key: string; label: string; orderCount: number; quantity: number; total: MoneyValue; sharePercent: number | null }[];
  priceVariations: {
    productId: number;
    productName: string;
    categoryName: string;
    purchases: number;
    firstPrice: MoneyValue;
    lastPrice: MoneyValue;
    minPrice: MoneyValue;
    maxPrice: MoneyValue;
    averagePrice: MoneyValue;
    variationPercent: number | null;
  }[];
  categories: { id: number; name: string }[];
};
