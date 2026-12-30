import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { CashPageResponse } from "../../types/cash/session";
import type { TreasurySupplier } from "../../types/cash/treasury";
import type {
  AccountStatement,
  AccountingInvoice,
  AccountingPayment,
  AccountingPaymentCreateRequest,
  AdvanceCreateRequest,
  AdvanceResponse,
  AdvanceTarget,
  AgingReport,
  Counterparties,
  CounterpartySide,
  LedgerSettings,
  PaymentCandidate,
} from "../../types/cash/treasuryLedger";
import { NEWEST_FIRST, fetchAllPages, unwrap } from "./cashSessionService";

const PAGE_SIZE = 20;
const ledger = (path: string) => `${storeApiBase()}/treasury/ledger/${path}`;
const advances = (suffix = "") => `${storeApiBase()}/treasury/advances${suffix}`;
const payments = (suffix = "") => `${storeApiBase()}/accounting/payments${suffix}`;

export const TreasuryLedgerService = {
  settings: () => unwrap(httpStore.get<LedgerSettings>(ledger("settings"))),

  counterparties: (companyId: number, side: CounterpartySide) =>
    unwrap(httpStore.get<Counterparties>(ledger("counterparties"), { params: { companyId, side } })),

  statement: (params: { companyId: number; side: CounterpartySide; counterpartyId: number; from?: string; to?: string }) =>
    unwrap(httpStore.get<AccountStatement>(ledger("statement"), { params })),

  aging: (params: { companyId: number; side: CounterpartySide; asOf?: string }) =>
    unwrap(httpStore.get<AgingReport>(ledger("aging"), { params })),
};

export const AdvanceService = {
  list: (companyId: number, side: CounterpartySide, page: number) =>
    unwrap(
      httpStore.get<CashPageResponse<AdvanceResponse>>(advances(), {
        params: { companyId, side, page, size: PAGE_SIZE, sort: NEWEST_FIRST },
      }),
    ),
  create: (payload: AdvanceCreateRequest) => unwrap(httpStore.post<AdvanceResponse>(advances(), payload)),
  targets: (id: number) => unwrap(httpStore.get<AdvanceTarget[]>(advances(`/${id}/targets`))),
  apply: (id: number, documentId: number, amount: number) =>
    unwrap(httpStore.post<AdvanceResponse>(advances(`/${id}/apply`), { documentId, amount })),
  void: (id: number, reason: string) => unwrap(httpStore.post<AdvanceResponse>(advances(`/${id}/void`), { reason })),
};

export const PaymentReconciliationService = {
  list: (companyId: number) => unwrap(httpStore.get<AccountingPayment[]>(payments(), { params: { companyId } })),
  create: (payload: AccountingPaymentCreateRequest) =>
    unwrap(httpStore.post<AccountingPayment>(payments(), payload)),
  confirm: (id: number, paymentMethodId: number) =>
    unwrap(httpStore.post<AccountingPayment>(payments(`/${id}/confirm`), { paymentMethodId })),
  cancel: (id: number) => unwrap(httpStore.post<AccountingPayment>(payments(`/${id}/cancel`))),
  candidates: (id: number) => unwrap(httpStore.get<PaymentCandidate[]>(payments(`/${id}/candidates`))),
  reconcile: (id: number, allocations: { invoiceId: number; amount: number }[]) =>
    unwrap(httpStore.post<AccountingPayment>(payments(`/${id}/reconcile`), { allocations })),
  listPartners: (type: "CUSTOMER" | "SUPPLIER") =>
    fetchAllPages<TreasurySupplier>(`${storeApiBase()}/partners`, { type }),
  listInvoices: (companyId: number) =>
    fetchAllPages<AccountingInvoice>(`${storeApiBase()}/accounting/invoices`, { companyId }),
};
