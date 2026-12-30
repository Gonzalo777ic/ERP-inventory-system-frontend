import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { BRANCH_ROLES, BRANCHES_PATH } from "@/pages/branches/branchPaths";

const BranchesPage = lazyPage(() => import("@/pages/branches/BranchesPage"));

/**
 * Gestión de sucursales.
 * Invócala como función dentro del layout protegido: {branchRoutes()}.
 */
export function branchRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={BRANCH_ROLES} />}>
      <Route path={BRANCHES_PATH} element={<BranchesPage />} />
    </Route>
  );
}
