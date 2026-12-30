import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { CRM_PATHS } from "@/pages/crm/crmPaths";

const CrmForecastPage = lazyPage(() => import("@/pages/crm/CrmForecastPage"));
const CrmLeadsPage = lazyPage(() => import("@/pages/crm/CrmLeadsPage"));
const CrmPipelinesPage = lazyPage(() => import("@/pages/crm/CrmPipelinesPage"));
const CrmTasksPage = lazyPage(() => import("@/pages/crm/CrmTasksPage"));

/** Mismos roles que el kanban /crm. */
const CRM_ROLES = ["ROLE_ADMIN", "ROLE_SELLER", "ROLE_VENDOR"];

/**
 * Rutas adicionales del CRM.
 * Invócala como función dentro del layout protegido: {crmRoutes()}.
 */
export function crmRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={CRM_ROLES} />}>
      <Route path={CRM_PATHS.leads} element={<CrmLeadsPage />} />
      <Route path={CRM_PATHS.pipelines} element={<CrmPipelinesPage />} />
      <Route path={CRM_PATHS.tasks} element={<CrmTasksPage />} />
      <Route path={CRM_PATHS.forecast} element={<CrmForecastPage />} />
    </Route>
  );
}
