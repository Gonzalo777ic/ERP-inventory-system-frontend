import { serviceGet, type ServiceSource } from "../serviceClient";

export type DashboardPoint = { label: string; value: number | null };

export type DashboardItem = { id: number; label: string; value: number | null; link: string | null };

export type DashboardKpi = {
  code: string;
  value: number | null;
  currency: string | null;
  count: number | null;
  series: DashboardPoint[] | null;
  items: DashboardItem[] | null;
};

export const DASHBOARD_WIDGETS_BY_SOURCE: Record<ServiceSource, readonly string[]> = {
  commercial: [
    "SALES_TODAY",
    "SALES_MONTH",
    "SALES_TREND",
    "CASH_BALANCE",
    "CASH_FLOW",
    "AR_OUTSTANDING",
    "AR_OVERDUE",
    "AR_AGING",
  ],
  inventory: ["STOCK_LOW", "STOCK_VALUE"],
};

export function widgetsFor(source: ServiceSource, codes: string[]): string[] {
  return codes.filter((code) => DASHBOARD_WIDGETS_BY_SOURCE[source].includes(code));
}

export function sourceOfWidget(code: string): ServiceSource | null {
  if (DASHBOARD_WIDGETS_BY_SOURCE.commercial.includes(code)) return "commercial";
  if (DASHBOARD_WIDGETS_BY_SOURCE.inventory.includes(code)) return "inventory";
  return null;
}

export const dashboardKpiKeys = {
  all: ["dashboard-kpis"] as const,
  widgets: (source: ServiceSource, codes: string[]) => ["dashboard-kpis", source, codes.join(",")] as const,
};

export const DashboardKpiService = {
  kpis: async (source: ServiceSource, codes: string[]): Promise<DashboardKpi[]> => {
    const data = await serviceGet<{ widgets: DashboardKpi[] }>(source, "/dashboard/kpis", {
      params: { widgets: codes.join(",") },
    });
    return data.widgets ?? [];
  },
};
