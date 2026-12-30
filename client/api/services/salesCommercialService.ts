import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import { fetchAllCommercialPages } from "./commercialApi";
import { withPartnerNames } from "./partnerService";
import {
  SALE_CONFIRMED_ORDER_STATUS,
  SALE_QUOTATION_STATUSES,
  type SaleOrderDto,
  type SaleOrderStatus,
  type SaleOrderView,
} from "../../types/salesCommercial";

export const SALES_COMMERCIAL_STALE_MS = 60_000;

export const salesCommercialQueryKeys = {
  all: ["sales-commercial"] as const,
  quotations: () => [...salesCommercialQueryKeys.all, "quotations"] as const,
  orders: () => [...salesCommercialQueryKeys.all, "orders"] as const,
  document: (id: number) => [...salesCommercialQueryKeys.all, "document", id] as const,
};

const saleOrdersUrl = (suffix = "") => `${storeApiBase()}/sales/orders${suffix}`;

async function listByStatuses(statuses: readonly SaleOrderStatus[]): Promise<SaleOrderView[]> {
  const groups = await Promise.all(
    statuses.map((status) =>
      fetchAllCommercialPages<SaleOrderDto>(saleOrdersUrl(), { status }),
    ),
  );
  const documents = groups.flat().sort((a, b) => b.id - a.id);
  return withPartnerNames(documents);
}

export const SalesCommercialService = {
  listQuotations: (): Promise<SaleOrderView[]> => listByStatuses(SALE_QUOTATION_STATUSES),

  listOrders: (): Promise<SaleOrderView[]> => listByStatuses([SALE_CONFIRMED_ORDER_STATUS]),

  getDocument: async (id: number): Promise<SaleOrderView> => {
    const { data } = await httpStore.get<SaleOrderDto>(saleOrdersUrl(`/${id}`));
    const [view] = await withPartnerNames([data]);
    return view;
  },
};
