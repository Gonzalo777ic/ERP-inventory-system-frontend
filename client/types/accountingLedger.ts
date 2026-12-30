import type { AccountType } from "./accounting";

export type AccountingPeriodStatus = "OPEN" | "CLOSED";

export interface AccountingPeriod {
  id: number;
  companyId: number;
  code: string;
  startDate: string;
  endDate: string;
  status: AccountingPeriodStatus;
  closedAt: string | null;
  closedBy: string | null;
}

export interface LedgerAccount {
  code: string;
  name: string;
  accountClass: AccountType;
}

export interface TrialBalanceLine {
  accountCode: string;
  accountName: string;
  accountClass: AccountType;
  totalDebit: number;
  totalCredit: number;
  balanceDebit: number;
  balanceCredit: number;
}

export interface TrialBalance {
  fromDate: string;
  toDate: string;
  currencyCode: string;
  totalDebit: number;
  totalCredit: number;
  lines: TrialBalanceLine[];
}

export interface GeneralLedgerMovement {
  entryId: number;
  entryDate: string;
  concept: string;
  referenceDocument: string | null;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface GeneralLedger {
  accountCode: string;
  accountName: string;
  accountClass: AccountType;
  currencyCode: string;
  openingBalance: number;
  closingBalance: number;
  movements: GeneralLedgerMovement[];
}

export type BalanceSheetSectionKey = "ASSETS" | "LIABILITIES" | "EQUITY" | "NET_INCOME";

export interface BalanceSheetSection {
  section: BalanceSheetSectionKey;
  total: number;
  accounts: { accountCode: string; accountName: string; balance: number }[];
}

export interface BalanceSheet {
  asOf: string;
  currencyCode: string;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  netIncome: number;
  balanced: boolean;
  sections: BalanceSheetSection[];
}

export interface Comparison {
  current: number;
  previous: number;
  variance: number;
  variancePercent: number | null;
}

export interface StatementRange {
  periodId: number | null;
  code: string;
  fromDate: string;
  toDate: string;
}

export interface IncomeStatementLine {
  accountCode: string;
  accountName: string;
  amounts: Comparison;
}

export interface IncomeStatement {
  currencyCode: string;
  current: StatementRange;
  previous: StatementRange;
  income: IncomeStatementLine[];
  expenses: IncomeStatementLine[];
  totalIncome: Comparison;
  totalExpenses: Comparison;
  netIncome: Comparison;
}

export interface CostCenter {
  id: number;
  code: string;
  name: string;
}

export interface AllocationShare {
  costCenterId: number;
  percent: number;
}

export interface AllocationRule {
  id: number;
  account: LedgerAccount;
  shares: AllocationShare[];
}

export interface CostCenterResult {
  currency: string;
  lines: { costCenterId: number | null; label: string; income: number; expense: number; result: number }[];
  totalIncome: number;
  totalExpense: number;
  totalResult: number;
}

export interface BudgetSummary {
  id: number;
  name: string;
  periodId: number;
  periodCode: string;
  lineCount: number;
}

export interface BudgetExecution {
  budgeted: number;
  actual: number;
  variance: number;
  executionPercent: number | null;
}

export interface BudgetReportLine {
  account: LedgerAccount;
  costCenterId: number | null;
  costCenterLabel: string | null;
  execution: BudgetExecution;
}

export interface BudgetReport {
  id: number;
  name: string;
  periodId: number;
  periodCode: string;
  fromDate: string;
  toDate: string;
  currency: string;
  lines: BudgetReportLine[];
  income: BudgetExecution;
  expenses: BudgetExecution;
  result: BudgetExecution;
}

export interface BudgetRequest {
  companyId: number;
  periodId: number;
  name: string;
  lines: { accountCode: string; costCenterId: number | null; amount: number }[];
}

export type FixedAssetStatus = "ACTIVE" | "FULLY_DEPRECIATED" | "DISPOSED";

export interface FixedAsset {
  id: number;
  code: string;
  name: string;
  acquisitionDate: string;
  depreciationStart: string;
  cost: number;
  residualValue: number;
  usefulLifeMonths: number;
  monthlyDepreciation: number;
  accumulatedDepreciation: number;
  bookValue: number;
  nextMonth: string | null;
  status: FixedAssetStatus;
  assetAccount: LedgerAccount;
  accumulatedAccount: LedgerAccount;
  expenseAccount: LedgerAccount;
  costCenterId: number | null;
  currency: string;
  charges: { id: number; date: string; amount: number; journalEntryId: number }[];
}

export interface FixedAssetRequest {
  companyId: number;
  code: string;
  name: string;
  acquisitionDate: string;
  depreciationStart: string | null;
  cost: number;
  residualValue: number;
  usefulLifeMonths: number;
  assetAccountCode: string;
  accumulatedAccountCode: string;
  expenseAccountCode: string;
  costCenterId: number | null;
}

export interface EntryLineInput {
  accountCode: string;
  debit: number;
  credit: number;
  costCenterId: number | null;
}

export interface ManualEntryRequest {
  companyId: number;
  journalId: number | null;
  entryDate: string;
  concept: string;
  referenceDocument: string | null;
  post: boolean;
  lines: EntryLineInput[];
}

export type RecurrenceFrequency = "MONTHLY" | "QUARTERLY" | "YEARLY";
export type RecurringStatus = "ACTIVE" | "PAUSED" | "FINISHED";

export interface RecurringEntry {
  id: number;
  journalId: number;
  concept: string;
  frequency: RecurrenceFrequency;
  startDate: string;
  endDate: string | null;
  nextRunDate: string | null;
  generatedCount: number;
  lastEntryId: number | null;
  lastError: string | null;
  status: RecurringStatus;
  total: number;
  currency: string;
  lines: { account: LedgerAccount; debit: number; credit: number; costCenterId: number | null }[];
}

export interface RecurringRequest {
  companyId: number;
  journalId: number | null;
  concept: string;
  frequency: RecurrenceFrequency;
  startDate: string;
  endDate: string | null;
  lines: EntryLineInput[];
}
