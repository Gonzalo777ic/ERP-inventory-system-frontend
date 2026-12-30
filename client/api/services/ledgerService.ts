import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { AccountType } from "../../types/accounting";
import type {
  AccountingPeriod,
  AllocationRule,
  AllocationShare,
  BalanceSheet,
  BudgetReport,
  BudgetRequest,
  BudgetSummary,
  CostCenter,
  CostCenterResult,
  FixedAsset,
  FixedAssetRequest,
  GeneralLedger,
  IncomeStatement,
  LedgerAccount,
  ManualEntryRequest,
  RecurringEntry,
  RecurringRequest,
  TrialBalance,
} from "../../types/accountingLedger";

const url = (path: string) => `${storeApiBase()}/accounting${path}`;

async function get<T>(path: string, params?: object): Promise<T> {
  return (await httpStore.get<T>(url(path), { params })).data;
}

async function post<T>(path: string, body?: object, params?: object): Promise<T> {
  return (await httpStore.post<T>(url(path), body ?? {}, { params })).data;
}

async function put<T>(path: string, body: object): Promise<T> {
  return (await httpStore.put<T>(url(path), body)).data;
}

type Range = { fromDate: string; toDate: string };
type CenterInput = { companyId: number; code: string; name: string };
type RuleInput = { companyId: number; accountCode: string; shares: AllocationShare[] };

export const LedgerService = {
  listAccounts: (companyId: number) => get<LedgerAccount[]>("/ledger-accounts", { companyId }),
  createAccount: (body: { companyId: number; code: string; name: string; accountClass: AccountType }) =>
    post<unknown>("/accounts", { ...body, allowsPosting: true }),

  listPeriods: (companyId: number) => get<AccountingPeriod[]>("/periods", { companyId }),
  openPeriod: (body: { companyId: number; code: string; startDate: string; endDate: string }) =>
    post<AccountingPeriod>("/periods", body),
  closePeriod: (id: number) => post<AccountingPeriod>(`/periods/${id}/close`),

  trialBalance: (companyId: number, range: Range) =>
    get<TrialBalance>("/reports/trial-balance", { companyId, ...range }),
  generalLedger: (companyId: number, accountCode: string, range: Range) =>
    get<GeneralLedger>("/reports/general-ledger", { companyId, accountCode, ...range }),
  balanceSheet: (companyId: number, asOf: string) =>
    get<BalanceSheet>("/reports/balance-sheet", { companyId, asOf }),
  incomeStatement: (companyId: number, periodId: number) =>
    get<IncomeStatement>("/reports/income-statement", { companyId, periodId }),

  createEntry: (body: ManualEntryRequest) => post<{ id: number }>("/journal-entries/manual", body),
  postEntry: (id: number) => post<{ id: number }>(`/journal-entries/${id}/post`),
  reverseEntry: (id: number, reversalDate: string) =>
    post<{ id: number }>(`/journal-entries/${id}/void`, { reversalDate }),

  listCostCenters: (companyId: number) => get<CostCenter[]>("/cost-centers", { companyId }),
  createCostCenter: (body: CenterInput) => post<CostCenter>("/cost-centers", body),
  updateCostCenter: (id: number, body: CenterInput) => put<CostCenter>(`/cost-centers/${id}`, body),
  retireCostCenter: (id: number) => post<void>(`/cost-centers/${id}/retire`),
  listRules: (companyId: number) => get<AllocationRule[]>("/cost-centers/rules", { companyId }),
  createRule: (body: RuleInput) => post<AllocationRule>("/cost-centers/rules", body),
  updateRule: (id: number, body: RuleInput) => put<AllocationRule>(`/cost-centers/rules/${id}`, body),
  retireRule: (id: number) => post<void>(`/cost-centers/rules/${id}/retire`),
  costCenterResults: (companyId: number, range: Range) =>
    get<CostCenterResult>("/cost-centers/results", { companyId, ...range }),

  listBudgets: (companyId: number) => get<BudgetSummary[]>("/budgets", { companyId }),
  budgetReport: (id: number) => get<BudgetReport>(`/budgets/${id}`),
  createBudget: (body: BudgetRequest) => post<BudgetReport>("/budgets", body),
  updateBudget: (id: number, body: BudgetRequest) => put<BudgetReport>(`/budgets/${id}`, body),
  retireBudget: (id: number) => post<void>(`/budgets/${id}/retire`),

  listAssets: (companyId: number) => get<FixedAsset[]>("/fixed-assets", { companyId }),
  createAsset: (body: FixedAssetRequest) => post<FixedAsset>("/fixed-assets", body),
  disposeAsset: (id: number) => post<FixedAsset>(`/fixed-assets/${id}/dispose`),
  depreciate: (companyId: number, month: string) =>
    post<{ month: string; charges: number; total: number; currency: string }>("/fixed-assets/depreciation", {
      companyId,
      month,
    }),

  listRecurring: (companyId: number) => get<RecurringEntry[]>("/recurring-entries", { companyId }),
  createRecurring: (body: RecurringRequest) => post<RecurringEntry>("/recurring-entries", body),
  pauseRecurring: (id: number) => post<RecurringEntry>(`/recurring-entries/${id}/pause`),
  resumeRecurring: (id: number) => post<RecurringEntry>(`/recurring-entries/${id}/resume`),
  retireRecurring: (id: number) => post<void>(`/recurring-entries/${id}/retire`),
  runRecurring: (companyId: number) =>
    post<{ generated: number; failed: number }>("/recurring-entries/run", undefined, { companyId }),
};
