/** Contratos de lectura de Contabilidad entregados por el servicio comercial. */

export type AccountType =
  | "ASSET"
  | "LIABILITY"
  | "EQUITY"
  | "INCOME"
  | "EXPENSE"
  | "OFF_BALANCE";

export type JournalKind = "SALES" | "PURCHASES" | "BANK" | "CASH" | "MISC";

export type JournalEntryStatus = "DRAFT" | "POSTED" | "REVERSED";

export interface AccountingCompany {
  id: number;
  name: string;
  taxId: string | null;
  defaultCompany: boolean;
}

export type AccountingInvoiceKind = "CUSTOMER" | "VENDOR";

export type AccountingInvoiceStatus =
  | "DRAFT"
  | "POSTED"
  | "PARTIALLY_PAID"
  | "PAID"
  | "CANCELLED";

export type LedgerDocumentStatus =
  | "OPEN"
  | "PARTIAL"
  | "PAID"
  | "OVERDUE"
  | "CANCELLED";

export type LedgerInstallmentStatus = "OPEN" | "PARTIAL" | "PAID" | "OVERDUE";

export interface AccountRef {
  code: string;
  name: string;
}

export interface AccountingJournal {
  id: number;
  companyId: number;
  code: string;
  name: string;
  kind: JournalKind;
  defaultAccountId: number | null;
}

export interface JournalEntryLine {
  id: number;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  memo: string | null;
  costCenterId: number | null;
}

export interface JournalEntry {
  key: string;
  id: number;
  number: string;
  journalId: number;
  entryDate: string;
  concept: string;
  referenceDocument: string | null;
  status: JournalEntryStatus;
  reversalOfId: number | null;
  currency: string;
  totalDebit: number;
  totalCredit: number;
  balanced: boolean;
  lines: JournalEntryLine[];
}

export interface JournalEntryListQuery {
  search?: string;
  journalId?: number;
  status?: JournalEntryStatus;
}

export interface AccountingInvoiceLine {
  key: string;
  description: string;
  account: AccountRef | null;
  amount: number;
}

export interface AccountingInvoice {
  id: number;
  number: string;
  kind: AccountingInvoiceKind;
  partnerName: string;
  partnerDocument: string;
  issueDate: string;
  dueDate: string | null;
  status: AccountingInvoiceStatus;
  subtotal: number;
  taxTotal: number;
  total: number;
  paidAmount: number;
  balance: number;
  currency: string;
  journalId: number | null;
  journalEntryId: number | null;
  lines: AccountingInvoiceLine[];
}

export interface LedgerInstallment {
  id: number;
  number: number;
  dueDate: string;
  expectedAmount: number;
  paidAmount: number;
  status: LedgerInstallmentStatus;
}

export interface LedgerDocument {
  id: number;
  number: string;
  partnerName: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  currency: string;
  status: LedgerDocumentStatus;
  account: AccountRef | null;
  installments: LedgerInstallment[];
}

export interface AccountingHubSummary {
  draftEntries: number;
  postedEntries: number;
  openInvoices: number;
  arOpenBalance: number;
  apOpenBalance: number;
  overdueArCount: number;
  overdueApCount: number;
  currency: string;
}
