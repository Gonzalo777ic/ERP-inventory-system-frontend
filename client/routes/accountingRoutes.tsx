import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { ACCOUNTING_PATHS } from "@/data/accountingPaths";

const AccountingPeriodsPage = lazyPage(() => import("@/pages/accounting/AccountingPeriodsPage"));
const BalanceSheetPage = lazyPage(() => import("@/pages/accounting/BalanceSheetPage"));
const BudgetsPage = lazyPage(() => import("@/pages/accounting/BudgetsPage"));
const CostCentersPage = lazyPage(() => import("@/pages/accounting/CostCentersPage"));
const FixedAssetsPage = lazyPage(() => import("@/pages/accounting/FixedAssetsPage"));
const GeneralLedgerPage = lazyPage(() => import("@/pages/accounting/GeneralLedgerPage"));
const IncomeStatementPage = lazyPage(() => import("@/pages/accounting/IncomeStatementPage"));
const LedgerAccountsPage = lazyPage(() => import("@/pages/accounting/LedgerAccountsPage"));
const OutboxPage = lazyPage(() => import("@/pages/accounting/OutboxPage"));
const PostingConfigPage = lazyPage(() => import("@/pages/accounting/PostingConfigPage"));
const RecurringEntriesPage = lazyPage(() => import("@/pages/accounting/RecurringEntriesPage"));
const TrialBalancePage = lazyPage(() => import("@/pages/accounting/TrialBalancePage"));

/** Mismos roles que las pantallas actuales de contabilidad. */
const ACCOUNTING_ROLES = ["ROLE_ADMIN", "ROLE_INVENTORY_MANAGER"];

/**
 * Rutas adicionales de contabilidad.
 * Invócala como función dentro del layout protegido: {accountingRoutes()}.
 */
export function accountingRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={ACCOUNTING_ROLES} />}>
      <Route path={ACCOUNTING_PATHS.periods} element={<AccountingPeriodsPage />} />
      <Route path={ACCOUNTING_PATHS.accounts} element={<LedgerAccountsPage />} />
      <Route path={ACCOUNTING_PATHS.trialBalance} element={<TrialBalancePage />} />
      <Route path={ACCOUNTING_PATHS.generalLedger} element={<GeneralLedgerPage />} />
      <Route path={ACCOUNTING_PATHS.balanceSheet} element={<BalanceSheetPage />} />
      <Route path={ACCOUNTING_PATHS.incomeStatement} element={<IncomeStatementPage />} />
      <Route path={ACCOUNTING_PATHS.costCenters} element={<CostCentersPage />} />
      <Route path={ACCOUNTING_PATHS.budgets} element={<BudgetsPage />} />
      <Route path={ACCOUNTING_PATHS.fixedAssets} element={<FixedAssetsPage />} />
      <Route path={ACCOUNTING_PATHS.recurring} element={<RecurringEntriesPage />} />
      <Route path={ACCOUNTING_PATHS.posting} element={<PostingConfigPage />} />
      <Route path={ACCOUNTING_PATHS.outbox} element={<OutboxPage />} />
    </Route>
  );
}
