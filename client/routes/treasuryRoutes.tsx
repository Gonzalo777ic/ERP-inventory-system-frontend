import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { TREASURY_PATHS } from "@/pages/treasury/treasuryPaths";

const AccountStatementsPage = lazyPage(() => import("@/pages/treasury/AccountStatementsPage"));
const AdvancesPage = lazyPage(() => import("@/pages/treasury/AdvancesPage"));
const AgingReportPage = lazyPage(() => import("@/pages/treasury/AgingReportPage"));
const BankReconciliationPage = lazyPage(() => import("@/pages/treasury/BankReconciliationPage"));
const CashBankTransfersPage = lazyPage(() => import("@/pages/treasury/CashBankTransfersPage"));
const CashFlowPage = lazyPage(() => import("@/pages/treasury/CashFlowPage"));
const ExchangeRatesPage = lazyPage(() => import("@/pages/treasury/ExchangeRatesPage"));
const MassVendorPaymentsPage = lazyPage(() => import("@/pages/treasury/MassVendorPaymentsPage"));
const PaymentReconciliationPage = lazyPage(() => import("@/pages/treasury/PaymentReconciliationPage"));

/** Mismos roles que la pantalla de Caja. */
const TREASURY_ROLES = ["ROLE_ADMIN", "ROLE_SELLER", "ROLE_VENDOR"];

/**
 * Rutas de tesorería.
 * Invócala como función dentro del layout protegido: {treasuryRoutes()}.
 */
export function treasuryRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={TREASURY_ROLES} />}>
      <Route path={TREASURY_PATHS.transfers} element={<CashBankTransfersPage />} />
      <Route path={TREASURY_PATHS.massPayments} element={<MassVendorPaymentsPage />} />
      <Route path={TREASURY_PATHS.reconciliation} element={<BankReconciliationPage />} />
      <Route path={TREASURY_PATHS.cashFlow} element={<CashFlowPage />} />
      <Route path={TREASURY_PATHS.exchangeRates} element={<ExchangeRatesPage />} />
      <Route path={TREASURY_PATHS.statements} element={<AccountStatementsPage />} />
      <Route path={TREASURY_PATHS.aging} element={<AgingReportPage />} />
      <Route path={TREASURY_PATHS.advances} element={<AdvancesPage />} />
      <Route path={TREASURY_PATHS.paymentReconciliation} element={<PaymentReconciliationPage />} />
    </Route>
  );
}
