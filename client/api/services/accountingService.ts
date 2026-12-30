import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type {
  AccountingCompany,
  AccountingHubSummary,
  AccountingInvoice,
  AccountingJournal,
  JournalEntry,
  JournalEntryListQuery,
  LedgerDocument,
} from "../../types/accounting";

const accountingUrl = (suffix: string) =>
  `${storeApiBase()}/accounting/overview${suffix}`;

async function get<T>(suffix: string, params?: object): Promise<T> {
  const { data } = await httpStore.get<T>(accountingUrl(suffix), { params });
  return data;
}

export interface PayablePaymentInput {
  paymentDate: string;
  amount: number;
  referenceNumber: string | null;
  paymentMethodId: number;
}

export const AccountingService = {
  listCompanies: () => get<AccountingCompany[]>("/companies"),

  listJournals: (companyId: number) =>
    get<AccountingJournal[]>("/journals", { companyId }),

  listEntries: (companyId: number, { search, journalId, status }: JournalEntryListQuery = {}) =>
    get<JournalEntry[]>("/entries", {
      companyId,
      search: search?.trim() || undefined,
      journalId,
      status,
    }),

  listInvoices: (companyId: number) =>
    get<AccountingInvoice[]>("/invoices", { companyId }),

  listAccountsReceivable: (companyId: number) =>
    get<LedgerDocument[]>("/accounts-receivable", { companyId }),

  listAccountsPayable: (companyId: number) =>
    get<LedgerDocument[]>("/accounts-payable", { companyId }),

  payAccountsPayable: async (id: number, input: PayablePaymentInput): Promise<void> => {
    await httpStore.post(`${storeApiBase()}/accounting/accounts-payable/${id}/payments`, input);
  },

  getHubSummary: (companyId: number) =>
    get<AccountingHubSummary>("/summary", { companyId }),
};
