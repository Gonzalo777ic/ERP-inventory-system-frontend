import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { SECURITY_PATHS } from "@/pages/security/securityCatalog";

const AclPage = lazyPage(() => import("@/pages/security/AclPage"));
const CompaniesPage = lazyPage(() => import("@/pages/security/CompaniesPage"));
const CompanyMembershipsPage = lazyPage(() => import("@/pages/security/CompanyMembershipsPage"));
const SessionsPage = lazyPage(() => import("@/pages/security/SessionsPage"));

/** Los endpoints de ACL, sesiones y usuarios de identidad exigen administración. */
const SECURITY_ROLES = ["ROLE_ADMIN"];

/**
 * Rutas de roles y permisos, sesiones y compañías.
 * Invócala como función dentro del layout protegido: {securityRoutes()}.
 */
export function securityRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={SECURITY_ROLES} />}>
      <Route path={SECURITY_PATHS.roles} element={<AclPage tab="roles" />} />
      <Route path={SECURITY_PATHS.permissions} element={<AclPage tab="permissions" />} />
      <Route path={SECURITY_PATHS.groups} element={<AclPage tab="groups" />} />
      <Route path={SECURITY_PATHS.sessions} element={<SessionsPage />} />
      <Route path={SECURITY_PATHS.companies} element={<CompaniesPage />} />
      <Route path={SECURITY_PATHS.companyMemberships} element={<CompanyMembershipsPage />} />
    </Route>
  );
}
