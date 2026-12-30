import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { SALES_PATHS } from "@/pages/sales/salesPaths";

const SalesDiscountLimitsPage = lazyPage(() => import("@/pages/sales/SalesDiscountLimitsPage"));
const SalesQuotationFormPage = lazyPage(() => import("@/pages/sales/SalesQuotationFormPage"));
const SalesTargetsPage = lazyPage(() => import("@/pages/sales/SalesTargetsPage"));
const SalesTemplatesPage = lazyPage(() => import("@/pages/sales/SalesTemplatesPage"));
const SalesWarrantiesPage = lazyPage(() => import("@/pages/sales/SalesWarrantiesPage"));

/** Mismos roles que /sales. */
const SALES_ROLES = ["ROLE_ADMIN", "ROLE_SELLER", "ROLE_VENDOR"];

/**
 * Rutas adicionales de Ventas.
 * Invócala como función dentro del layout protegido: {salesRoutes()}.
 */
export function salesRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={SALES_ROLES} />}>
      <Route path={SALES_PATHS.newQuotation} element={<SalesQuotationFormPage key="new" />} />
      <Route path={SALES_PATHS.editQuotation} element={<SalesQuotationFormPage key="edit" />} />
      <Route path={SALES_PATHS.templates} element={<SalesTemplatesPage />} />
      <Route path={SALES_PATHS.targets} element={<SalesTargetsPage />} />
      <Route path={SALES_PATHS.warranties} element={<SalesWarrantiesPage />} />
      <Route path={SALES_PATHS.discountLimits} element={<SalesDiscountLimitsPage />} />
    </Route>
  );
}
