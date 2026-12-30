/** Tesorería — estados de cuenta, antigüedad, anticipos y conciliación de pagos. */
import type { CashMoney } from "./session";
import type { TreasuryCatalogItem } from "./treasury";

export type CounterpartySide = "CUSTOMER" | "SUPPLIER";

export type LedgerSettings = {
  baseCurrency: string;
  sides: TreasuryCatalogItem[];
  buckets: TreasuryCatalogItem[];
};

export type Counterparty = { id: number; name: string; documentNumber: string | null };
export type Counterparties = { available: boolean; items: Counterparty[] };

export type StatementLine = {
  date: string;
  kind: "INVOICE" | "PAYMENT" | "CREDIT_NOTE" | "ADVANCE";
  kindLabel: string;
  document: string;
  description: string;
  charge: CashMoney | null;
  credit: CashMoney | null;
  balance: CashMoney;
};

export type StatementAccount = {
  currency: string;
  openingBalance: CashMoney;
  totalCharges: CashMoney;
  totalCredits: CashMoney;
  closingBalance: CashMoney;
  lines: StatementLine[];
};

export type AccountStatement = {
  companyId: number;
  side: CounterpartySide;
  counterparty: Counterparty;
  from: string | null;
  to: string;
  accounts: StatementAccount[];
};

export type AgingRow = {
  counterpartyId: number | null;
  counterpartyName: string;
  buckets: Record<string, CashMoney>;
  total: CashMoney;
  overdue: CashMoney;
  advances: CashMoney;
};

export type AgingDocument = {
  documentId: number;
  document: string;
  counterpartyId: number | null;
  counterpartyName: string;
  installment: number | null;
  dueDate: string;
  daysOverdue: number;
  bucket: string;
  original: CashMoney;
  amount: CashMoney | null;
};

export type AgingReport = {
  companyId: number;
  side: CounterpartySide;
  asOf: string;
  currency: string;
  available: boolean;
  buckets: TreasuryCatalogItem[];
  totals: AgingRow;
  rows: AgingRow[];
  documents: AgingDocument[];
  missingRates: string[];
};

export type AdvanceStatus = "OPEN" | "APPLIED" | "VOIDED";

export type AdvanceApplication = {
  id: number;
  documentId: number;
  documentNumber: string;
  appliedOn: string;
  amount: CashMoney;
};

export type AdvanceResponse = {
  id: number;
  number: string;
  companyId: number;
  side: CounterpartySide;
  counterpartyId: number;
  counterpartyName: string;
  advanceDate: string;
  amount: CashMoney;
  applied: CashMoney;
  available: CashMoney;
  paymentMethodId: number;
  bankAccountId: number | null;
  cashSessionId: number | null;
  reference: string | null;
  concept: string | null;
  status: AdvanceStatus;
  applications: AdvanceApplication[];
};

export type AdvanceCreateRequest = {
  companyId: number;
  side: CounterpartySide;
  counterpartyId: number;
  advanceDate: string;
  amount: number;
  currency: string | null;
  paymentMethodId: number;
  bankAccountId: number | null;
  cashSessionId: number | null;
  reference: string | null;
  concept: string | null;
};

export type AdvanceTarget = {
  documentId: number;
  documentNumber: string;
  issueDate: string;
  dueDate: string;
  balance: CashMoney;
  suggested: CashMoney;
};

export const ADVANCE_STATUS_LABELS: Record<AdvanceStatus, string> = {
  OPEN: "Disponible",
  APPLIED: "Aplicado",
  VOIDED: "Anulado",
};

export type PaymentDirection = "INBOUND" | "OUTBOUND";
export type AccountingPaymentStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";

export type AccountingPayment = {
  id: number;
  companyId: number;
  partnerId: number;
  direction: PaymentDirection;
  paymentDate: string;
  amount: number;
  allocatedAmount: number;
  unallocated: number;
  currencyCode: string;
  referenceNumber: string | null;
  status: AccountingPaymentStatus;
  confirmedAt: string | null;
  allocations: { id: number; invoiceId: number; amount: number }[];
  paymentMethodId?: number | null;
};

export type AccountingPaymentCreateRequest = {
  companyId: number;
  partnerId: number;
  direction: PaymentDirection;
  paymentDate: string;
  amount: number;
  currencyCode: string | null;
  referenceNumber: string | null;
  paymentMethodId: number;
};

export type PaymentCandidate = {
  invoiceId: number;
  documentNumber: string;
  issueDate: string;
  dueDate: string | null;
  totalAmount: number;
  residual: number;
  suggested: number;
  currencyCode: string;
};

export type AccountingInvoice = {
  id: number;
  partnerId: number;
  side: "CUSTOMER" | "VENDOR";
  documentNumber: string;
};

export const PAYMENT_DIRECTION_LABELS: Record<PaymentDirection, string> = {
  INBOUND: "Cobro",
  OUTBOUND: "Pago",
};

export const ACCOUNTING_PAYMENT_STATUS_LABELS: Record<AccountingPaymentStatus, string> = {
  DRAFT: "Borrador",
  CONFIRMED: "Confirmado",
  CANCELLED: "Cancelado",
};
