import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { WORKFORCE_PATHS } from "@/pages/hr/workforce/workforcePaths";

const AbsenceInboxPage = lazyPage(() => import("@/pages/hr/workforce/AbsenceInboxPage"));
const AttendancePage = lazyPage(() => import("@/pages/hr/workforce/AttendancePage"));
const OrganizationPage = lazyPage(() => import("@/pages/hr/workforce/OrganizationPage"));
const OrgChartPage = lazyPage(() => import("@/pages/hr/workforce/OrgChartPage"));
const PayrollDetailPage = lazyPage(() => import("@/pages/hr/workforce/PayrollDetailPage"));
const PayrollPage = lazyPage(() => import("@/pages/hr/workforce/PayrollPage"));
const PayslipPage = lazyPage(() => import("@/pages/hr/workforce/PayslipPage"));

/** Mismos roles que los endpoints /api/hr. */
const HR_WORKFORCE_ROLES = ["ROLE_ADMIN", "ROLE_AUDITOR"];

/**
 * Rutas de organización, aprobación de ausencias, asistencia y planilla.
 * Invócala como función dentro del layout protegido: {hrWorkforceRoutes()}.
 */
export function hrWorkforceRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={HR_WORKFORCE_ROLES} />}>
      <Route path={WORKFORCE_PATHS.organization} element={<OrganizationPage />} />
      <Route path={WORKFORCE_PATHS.orgChart} element={<OrgChartPage />} />
      <Route path={WORKFORCE_PATHS.absenceInbox} element={<AbsenceInboxPage />} />
      <Route path={WORKFORCE_PATHS.attendance} element={<AttendancePage />} />
      <Route path={WORKFORCE_PATHS.payroll} element={<PayrollPage />} />
      <Route path={WORKFORCE_PATHS.payrollDetail} element={<PayrollDetailPage />} />
      <Route path={WORKFORCE_PATHS.payslip} element={<PayslipPage />} />
    </Route>
  );
}
