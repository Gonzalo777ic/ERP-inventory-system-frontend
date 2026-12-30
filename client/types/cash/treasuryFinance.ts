/** Tesorería — conciliación bancaria, flujo de caja y tipos de cambio. */
import type { CashMoney, CashMovementStatus, CashMovementType } from "./session";
import type { TreasuryCatalogItem } from "./treasury";

export type BankStatementStatus = "OPEN" | "CLOSED" | "CANCELLED";

export type BankStatementSettings = {
  template: string;
  maxLines: number;
  windowDays: number;
  defaultCurrency: string;
};

export type BankStatementSummary = {
  id: number;
  companyId: number;
  bankAccountId: number;
  fileName: string;
  currency: string;
  status: BankStatementStatus;
  periodStart: string;
  periodEnd: string;
  lineCount: number;
  matchedCount: number;
  importedAt: string;
};

export type ReconciliationMovement = {
  id: number;
  date: string;
  type: CashMovementType;
  concept: string | null;
  reference: string | null;
  amount: CashMoney;
  status: CashMovementStatus;
};

export type BankStatementLine = {
  id: number;
  lineNumber: number;
  date: string;
  description: string;
  reference: string | null;
  amount: CashMoney;
  movement: ReconciliationMovement | null;
};

export type BankStatementDetail = {
  statement: BankStatementSummary;
  total: CashMoney;
  matchedTotal: CashMoney;
  pendingTotal: CashMoney;
  lines: BankStatementLine[];
};

export type BankStatementImportRequest = {
  companyId: number;
  bankAccountId: number;
  fileName: string;
  currency: string | null;
  content: string;
};

export const BANK_STATEMENT_STATUS_LABELS: Record<BankStatementStatus, string> = {
  OPEN: "En conciliación",
  CLOSED: "Conciliado",
  CANCELLED: "Cancelado",
};

export type CashFlowSettings = {
  defaultDays: number;
  maxDays: number;
  currency: string;
  groupings: TreasuryCatalogItem[];
};

export type CashFlowFilters = {
  companyId: number;
  from?: string;
  to?: string;
  grouping?: string;
  openingBalance?: number;
  includeOverdue: boolean;
};

export type CashFlowPeriod = {
  start: string;
  end: string;
  overdue: boolean;
  inflow: CashMoney;
  outflow: CashMoney;
  net: CashMoney;
  cumulative: CashMoney;
};

export type CashFlowKind = "RECEIVABLE" | "PAYABLE";

export type CashFlowItem = {
  kind: CashFlowKind;
  documentId: number;
  document: string;
  partnerName: string;
  installment: number | null;
  dueDate: string;
  overdue: boolean;
  original: CashMoney;
  amount: CashMoney | null;
};

export type CashFlowResponse = {
  companyId: number;
  from: string;
  to: string;
  grouping: string;
  currency: string;
  receivablesIncluded: boolean;
  openingBalance: CashMoney;
  totalInflow: CashMoney;
  totalOutflow: CashMoney;
  netFlow: CashMoney;
  closingBalance: CashMoney;
  missingRates: string[];
  periods: CashFlowPeriod[];
  items: CashFlowItem[];
};

export const CASH_FLOW_KIND_LABELS: Record<CashFlowKind, string> = {
  RECEIVABLE: "Cobro",
  PAYABLE: "Pago",
};

export type ExchangeRateSettings = {
  baseCurrency: string;
  rateScale: number;
  batchMax: number;
};

export type ExchangeRateResponse = {
  id: number;
  currency: string;
  rateDate: string;
  rate: number;
  baseCurrency: string;
};

export type ExchangeRateRequest = {
  currency: string;
  rateDate: string;
  rate: number;
};

export type ConversionRequest = {
  key: string;
  amount: number;
  currency: string;
  date: string | null;
};

export type ConversionResult = {
  key: string | null;
  original: CashMoney;
  converted: CashMoney | null;
  rate: number | null;
  rateDate: string | null;
  date: string;
};
