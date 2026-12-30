import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { CashPageResponse } from "../../types/cash/session";
import type {
  BankStatementDetail,
  BankStatementImportRequest,
  BankStatementSettings,
  BankStatementSummary,
  CashFlowFilters,
  CashFlowResponse,
  CashFlowSettings,
  ConversionRequest,
  ConversionResult,
  ExchangeRateRequest,
  ExchangeRateResponse,
  ExchangeRateSettings,
  ReconciliationMovement,
} from "../../types/cash/treasuryFinance";
import { NEWEST_FIRST, unwrap } from "./cashSessionService";

const PAGE_SIZE = 20;
const RATE_SORT = "rateDate,desc";

const url = (path: string) => `${storeApiBase()}/treasury/${path}`;
const statement = (suffix = "") => url(`bank-statements${suffix}`);
const rates = (suffix = "") => url(`exchange-rates${suffix}`);

export const BankReconciliationService = {
  settings: () => unwrap(httpStore.get<BankStatementSettings>(statement("/settings"))),

  list: (companyId: number, page: number) =>
    unwrap(
      httpStore.get<CashPageResponse<BankStatementSummary>>(statement(), {
        params: { companyId, page, size: PAGE_SIZE, sort: NEWEST_FIRST },
      }),
    ),

  get: (id: number) => unwrap(httpStore.get<BankStatementDetail>(statement(`/${id}`))),

  importCsv: (payload: BankStatementImportRequest) =>
    unwrap(httpStore.post<BankStatementDetail>(statement(), payload)),

  candidates: (id: number, lineId: number) =>
    unwrap(httpStore.get<ReconciliationMovement[]>(statement(`/${id}/lines/${lineId}/candidates`))),

  match: (id: number, lineId: number, movementId: number) =>
    unwrap(httpStore.post<BankStatementDetail>(statement(`/${id}/lines/${lineId}/match`), { movementId })),

  unmatch: (id: number, lineId: number) =>
    unwrap(httpStore.post<BankStatementDetail>(statement(`/${id}/lines/${lineId}/unmatch`))),

  transition: (id: number, action: "close" | "reopen" | "cancel") =>
    unwrap(httpStore.post<BankStatementDetail>(statement(`/${id}/${action}`))),
};

export const CashFlowService = {
  settings: () => unwrap(httpStore.get<CashFlowSettings>(url("cash-flow/settings"))),
  project: (filters: CashFlowFilters) =>
    unwrap(httpStore.get<CashFlowResponse>(url("cash-flow"), { params: filters })),
};

/** Tipos de cambio manuales y conversión de importes a la moneda base. */
export const CurrencyConversionService = {
  settings: () => unwrap(httpStore.get<ExchangeRateSettings>(rates("/settings"))),

  listRates: (page: number) =>
    unwrap(
      httpStore.get<CashPageResponse<ExchangeRateResponse>>(rates(), {
        params: { page, size: PAGE_SIZE, sort: RATE_SORT },
      }),
    ),

  createRate: (payload: ExchangeRateRequest) => unwrap(httpStore.post<ExchangeRateResponse>(rates(), payload)),

  updateRate: (id: number, payload: ExchangeRateRequest) =>
    unwrap(httpStore.put<ExchangeRateResponse>(rates(`/${id}`), payload)),

  retireRate: async (id: number): Promise<void> => {
    await unwrap(httpStore.post<void>(rates(`/${id}/retire`)));
  },

  convert: (amount: number, currency: string, date?: string) =>
    unwrap(httpStore.get<ConversionResult>(rates("/convert"), { params: { amount, currency, date } })),

  convertBatch: async (requests: ConversionRequest[], batchMax: number): Promise<ConversionResult[]> => {
    const results: ConversionResult[] = [];
    for (let i = 0; i < requests.length; i += batchMax) {
      const chunk = requests.slice(i, i + batchMax);
      results.push(...(await unwrap(httpStore.post<ConversionResult[]>(rates("/convert-batch"), chunk))));
    }
    return results;
  },
};
