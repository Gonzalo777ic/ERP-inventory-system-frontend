import { http } from "../http";
import type {
  CreateVendorReturnPayload,
  StockLot,
  VendorReturn,
  VendorReturnAction,
} from "@/types/inventory/procurementDocuments";

const base = "/procurement/vendor-returns";
const lotsBase = "/inventory/items/product";

export const VendorReturnService = {
  list: async (purchaseOrderId?: number | null): Promise<VendorReturn[]> =>
    (await http.get<VendorReturn[]>(base, { params: { purchaseOrderId: purchaseOrderId ?? undefined } })).data,
  get: async (id: number): Promise<VendorReturn> => (await http.get<VendorReturn>(`${base}/${id}`)).data,
  create: async (payload: CreateVendorReturnPayload): Promise<VendorReturn> =>
    (await http.post<VendorReturn>(base, payload)).data,
  confirm: async (id: number): Promise<VendorReturn> => (await http.post<VendorReturn>(`${base}/${id}/confirm`)).data,
  cancel: async (id: number): Promise<VendorReturn> => (await http.post<VendorReturn>(`${base}/${id}/cancel`)).data,
  run: (action: VendorReturnAction, id: number): Promise<VendorReturn> => VendorReturnService[action](id),
  lotsOf: async (productId: number): Promise<StockLot[]> =>
    (await http.get<StockLot[]>(`${lotsBase}/${productId}`)).data,
};
