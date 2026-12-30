import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type {
  ArKpiReport,
  ReportsHubSummary,
  SalesKpiReport,
  StockKpiReport,
} from "../../types/reports";

const reportsUrl = (suffix: string) => `${storeApiBase()}/reports${suffix}`;

export const ReportsService = {
  async getHubSummary(): Promise<ReportsHubSummary> {
    const { data } = await httpStore.get<ReportsHubSummary>(reportsUrl("/hub"));
    return data;
  },

  async getSalesKpi(): Promise<SalesKpiReport> {
    const { data } = await httpStore.get<SalesKpiReport>(reportsUrl("/sales"));
    return data;
  },

  async getStockKpi(): Promise<StockKpiReport> {
    const { data } = await httpStore.get<StockKpiReport>(reportsUrl("/stock"));
    return data;
  },

  async getArKpi(): Promise<ArKpiReport> {
    const { data } = await httpStore.get<ArKpiReport>(reportsUrl("/ar"));
    return data;
  },
};
