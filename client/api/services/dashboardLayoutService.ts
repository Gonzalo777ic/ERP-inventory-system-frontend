import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";
import type { AuditFields } from "@/types/audit";
import type { CatalogOption } from "./aclService";

export const DASHBOARD_SETTINGS_PATH = "/settings/dashboard";
const FIRST_ORDER = 1;

export type DashboardWidgetSlot = { code: string; order: number | null };

export type RoleDashboardLayout = {
  roleId: number;
  roleName: string;
  companyId: number;
  widgets: DashboardWidgetSlot[];
  audit: AuditFields | null;
};

export type DashboardRoleOption = { id: number; name: string; description: string | null };

export const dashboardLayoutKeys = {
  all: ["dashboard-layout"] as const,
  widgets: ["dashboard-layout", "widgets"] as const,
  current: ["dashboard-layout", "current"] as const,
  roles: ["dashboard-layout", "roles"] as const,
  role: (roleId: number) => ["dashboard-layout", "role", roleId] as const,
};

const url = (suffix: string) => `${identityApiBase()}/dashboard${suffix}`;

export function orderedWidgetCodes(widgets: DashboardWidgetSlot[]): string[] {
  return [...widgets]
    .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER))
    .map((widget) => widget.code);
}

export const DashboardLayoutService = {
  current: async (): Promise<{ widgets: DashboardWidgetSlot[] }> =>
    (await httpAuth.get<{ widgets: DashboardWidgetSlot[] }>(url("/layout"))).data,

  widgets: async (): Promise<CatalogOption[]> => (await httpAuth.get<CatalogOption[]>(url("/widgets"))).data,

  roles: async (): Promise<DashboardRoleOption[]> => (await httpAuth.get<DashboardRoleOption[]>(url("/roles"))).data,

  roleLayout: async (roleId: number): Promise<RoleDashboardLayout> =>
    (await httpAuth.get<RoleDashboardLayout>(url(`/roles/${roleId}`))).data,

  configure: async (roleId: number, codes: string[]): Promise<RoleDashboardLayout> => {
    const widgets = codes.map((code, index) => ({ code, order: index + FIRST_ORDER }));
    return (await httpAuth.put<RoleDashboardLayout>(url(`/roles/${roleId}`), { widgets })).data;
  },
};
