import { parseApiError } from "@/lib/apiError";
import { http } from "../http";
import type {
  AgreementPrice,
  CreateFrameworkAgreementPayload,
  FrameworkAgreement,
  FrameworkAgreementAction,
} from "@/types/inventory/procurementDocuments";

const base = "/procurement/framework-agreements";
/** El backend responde 400 (DomainException) cuando no hay precio vigente. */
const NO_PRICE_STATUS = 400;

export const FrameworkAgreementService = {
  list: async (supplierId?: number | null): Promise<FrameworkAgreement[]> =>
    (await http.get<FrameworkAgreement[]>(base, { params: { supplierId: supplierId ?? undefined } })).data,
  get: async (id: number): Promise<FrameworkAgreement> =>
    (await http.get<FrameworkAgreement>(`${base}/${id}`)).data,
  create: async (payload: CreateFrameworkAgreementPayload): Promise<FrameworkAgreement> =>
    (await http.post<FrameworkAgreement>(base, payload)).data,
  activate: async (id: number): Promise<FrameworkAgreement> =>
    (await http.post<FrameworkAgreement>(`${base}/${id}/activate`)).data,
  close: async (id: number): Promise<FrameworkAgreement> =>
    (await http.post<FrameworkAgreement>(`${base}/${id}/close`)).data,
  retire: async (id: number): Promise<void> => {
    await http.delete(`${base}/${id}`);
  },
  run: async (action: FrameworkAgreementAction, id: number): Promise<void> => {
    await FrameworkAgreementService[action](id);
  },
  priceFor: async (supplierId: number, productId: number, onDate?: string): Promise<AgreementPrice | null> => {
    try {
      const response = await http.get<AgreementPrice>(`${base}/price`, {
        params: { supplierId, productId, onDate: onDate || undefined },
      });
      return response.data;
    } catch (error) {
      const failure = parseApiError(error, "");
      if (failure.status === NO_PRICE_STATUS && failure.message) {
        return null;
      }
      throw error;
    }
  },
};
