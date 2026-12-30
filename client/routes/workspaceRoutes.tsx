import { Route } from "react-router-dom";
import { DASHBOARD_SETTINGS_PATH } from "@/api/services/dashboardLayoutService";
import { NOTIFICATIONS_PATH } from "@/api/services/notificationService";
import { lazyPage } from "@/components/RouteBoundary";

const NotificationsPage = lazyPage(() => import("@/pages/NotificationsPage"));
const DashboardSettingsPage = lazyPage(() => import("@/pages/settings/DashboardSettingsPage"));

/** Invócala como función dentro del layout protegido: {workspaceRoutes()}. */
export function workspaceRoutes() {
  return (
    <>
      <Route path={NOTIFICATIONS_PATH} element={<NotificationsPage />} />
      <Route path={DASHBOARD_SETTINGS_PATH} element={<DashboardSettingsPage />} />
    </>
  );
}
