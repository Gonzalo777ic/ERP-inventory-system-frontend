import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { CashJournalOption, CashMovementVoidRequest, CashPageResponse } from "../../types/cash/session";
import type {
  CashBankTransferCreateRequest,
  CashBankTransferResponse,
  MassVendorPaymentCreateRequest,
  MassVendorPaymentResponse,
  TreasuryCatalogItem,
  TreasuryPayable,
  TreasurySupplier,
} from "../../types/cash/treasury";
import { NEWEST_FIRST, fetchAllPages, unwrap } from "./cashSessionService";

const transfersUrl = (suffix = "") => `${storeApiBase()}/treasury/cash-bank-transfers${suffix}`;
const paymentsUrl = (suffix = "") => `${storeApiBase()}/treasury/mass-vendor-payments${suffix}`;

const PAGE_SIZE = 20;
const BANK_JOURNAL_KIND = "BANK";
const SUPPLIER_TYPE = "SUPPLIER";

const pageParams = (companyId: number, page: number) => ({
  params: { companyId, page, size: PAGE_SIZE, sort: NEWEST_FIRST },
});

export const TreasuryService = {
  /** Tesorería guarda la cuenta bancaria como id local; se usa el diario bancario de la empresa. */
  listBankAccounts: (companyId: number): Promise<CashJournalOption[]> =>
    fetchAllPages<CashJournalOption>(`${storeApiBase()}/accounting/journals`, {
      companyId,
      kind: BANK_JOURNAL_KIND,
    }),

  listSuppliers: (): Promise<TreasurySupplier[]> =>
    fetchAllPages<TreasurySupplier>(`${storeApiBase()}/partners`, { type: SUPPLIER_TYPE }),

  listPayables: (companyId: number): Promise<TreasuryPayable[]> =>
    fetchAllPages<TreasuryPayable>(`${storeApiBase()}/accounting/accounts-payable`, { companyId }),

  listDirections: (): Promise<TreasuryCatalogItem[]> =>
    unwrap(httpStore.get<TreasuryCatalogItem[]>(transfersUrl("/directions"))),

  listTransfers: (companyId: number, page: number): Promise<CashPageResponse<CashBankTransferResponse>> =>
    unwrap(
      httpStore.get<CashPageResponse<CashBankTransferResponse>>(transfersUrl(), pageParams(companyId, page)),
    ),

  createTransfer: (payload: CashBankTransferCreateRequest): Promise<CashBankTransferResponse> =>
    unwrap(httpStore.post<CashBankTransferResponse>(transfersUrl(), payload)),

  postTransfer: (id: number): Promise<CashBankTransferResponse> =>
    unwrap(httpStore.post<CashBankTransferResponse>(transfersUrl(`/${id}/post`))),

  discardTransfer: (id: number): Promise<CashBankTransferResponse> =>
    unwrap(httpStore.post<CashBankTransferResponse>(transfersUrl(`/${id}/discard`))),

  voidTransfer: (id: number, payload: CashMovementVoidRequest): Promise<CashBankTransferResponse> =>
    unwrap(httpStore.post<CashBankTransferResponse>(transfersUrl(`/${id}/void`), payload)),

  listPayments: (companyId: number, page: number): Promise<CashPageResponse<MassVendorPaymentResponse>> =>
    unwrap(
      httpStore.get<CashPageResponse<MassVendorPaymentResponse>>(paymentsUrl(), pageParams(companyId, page)),
    ),

  createPayment: (payload: MassVendorPaymentCreateRequest): Promise<MassVendorPaymentResponse> =>
    unwrap(httpStore.post<MassVendorPaymentResponse>(paymentsUrl(), payload)),

  confirmPayment: (id: number): Promise<MassVendorPaymentResponse> =>
    unwrap(httpStore.post<MassVendorPaymentResponse>(paymentsUrl(`/${id}/confirm`))),

  postPayment: (id: number): Promise<MassVendorPaymentResponse> =>
    unwrap(httpStore.post<MassVendorPaymentResponse>(paymentsUrl(`/${id}/post`))),

  cancelPayment: (id: number): Promise<MassVendorPaymentResponse> =>
    unwrap(httpStore.post<MassVendorPaymentResponse>(paymentsUrl(`/${id}/cancel`))),
};
