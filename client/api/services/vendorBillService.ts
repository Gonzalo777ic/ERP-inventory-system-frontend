import { http } from "../http";
import type {
  CreateVendorBillPayload,
  PayVendorBillPayload,
  VendorBill,
  VendorBillAction,
  VendorBillTaxRate,
} from "@/types/inventory/procurementDocuments";

const base = "/procurement/vendor-bills";

export const VendorBillService = {
  list: async (): Promise<VendorBill[]> => (await http.get<VendorBill[]>(base)).data,
  taxRates: async (): Promise<VendorBillTaxRate[]> => (await http.get<VendorBillTaxRate[]>(`${base}/tax-rates`)).data,
  get: async (id: number): Promise<VendorBill> => (await http.get<VendorBill>(`${base}/${id}`)).data,
  create: async (payload: CreateVendorBillPayload): Promise<VendorBill> =>
    (await http.post<VendorBill>(base, payload)).data,
  post: async (id: number): Promise<VendorBill> => (await http.post<VendorBill>(`${base}/${id}/post`)).data,
  pay: async (id: number, payload?: PayVendorBillPayload): Promise<VendorBill> =>
    (await http.post<VendorBill>(`${base}/${id}/pay`, payload)).data,
  cancel: async (id: number): Promise<VendorBill> => (await http.post<VendorBill>(`${base}/${id}/cancel`)).data,
  run: (action: VendorBillAction, id: number): Promise<VendorBill> => VendorBillService[action](id),
};
