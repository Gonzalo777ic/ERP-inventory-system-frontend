import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { PROCUREMENT_PATHS } from "@/pages/purchases/procurementPaths";

const LandedCostsPage = lazyPage(() => import("@/pages/purchases/LandedCostsPage"));
const PurchaseApprovalsPage = lazyPage(() => import("@/pages/purchases/PurchaseApprovalsPage"));
const PurchaseReportPage = lazyPage(() => import("@/pages/purchases/PurchaseReportPage"));
const SupplierProfilePage = lazyPage(() => import("@/pages/purchases/SupplierProfilePage"));

const PROCUREMENT_ROLES = ["ROLE_ADMIN", "ROLE_COMPRAS"];

/**
 * Rutas de seguimiento de compras.
 * Invócala como función dentro del layout protegido: {procurementRoutes()}.
 */
export function procurementRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={PROCUREMENT_ROLES} />}>
      <Route path={PROCUREMENT_PATHS.approvals} element={<PurchaseApprovalsPage />} />
      <Route path={PROCUREMENT_PATHS.supplierProfile} element={<SupplierProfilePage />} />
      <Route path={PROCUREMENT_PATHS.report} element={<PurchaseReportPage />} />
      <Route path={PROCUREMENT_PATHS.landedCosts} element={<LandedCostsPage />} />
    </Route>
  );
}
