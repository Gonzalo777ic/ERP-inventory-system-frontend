import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { OPERATIONS_PATHS } from "@/pages/helpdesk/operationsFormat";

const CommissionsPage = lazyPage(() => import("@/pages/commissions/CommissionsPage"));
const HelpdeskInboxPage = lazyPage(() => import("@/pages/helpdesk/HelpdeskInboxPage"));
const SlaConfigPage = lazyPage(() => import("@/pages/helpdesk/SlaConfigPage"));
const TicketDetailPage = lazyPage(() => import("@/pages/helpdesk/TicketDetailPage"));
const ProjectDetailPage = lazyPage(() => import("@/pages/projects/ProjectDetailPage"));
const ProjectsPage = lazyPage(() => import("@/pages/projects/ProjectsPage"));

/** Los selectores de usuarios y empleados dependen de endpoints de identidad restringidos a administración. */
const OPERATIONS_ROLES = ["ROLE_ADMIN"];

/**
 * Rutas de comisiones, mesa de ayuda y proyectos.
 * Invócala como función dentro del layout protegido: {operationsRoutes()}.
 */
export function operationsRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={OPERATIONS_ROLES} />}>
      <Route path={OPERATIONS_PATHS.commissions} element={<CommissionsPage />} />
      <Route path={OPERATIONS_PATHS.helpdesk} element={<HelpdeskInboxPage />} />
      <Route path={OPERATIONS_PATHS.ticket(":id")} element={<TicketDetailPage />} />
      <Route path={OPERATIONS_PATHS.helpdeskSlas} element={<SlaConfigPage />} />
      <Route path={OPERATIONS_PATHS.projects} element={<ProjectsPage />} />
      <Route path={OPERATIONS_PATHS.project(":id")} element={<ProjectDetailPage />} />
    </Route>
  );
}
