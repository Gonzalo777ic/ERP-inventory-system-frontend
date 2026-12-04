import { http } from "../http";

const base = "/v1/purchasing";

export interface CatalogOption {
  code: string;
  label: string;
}

export interface NamedOption {
  id: number;
  code: string;
  name: string;
}

export interface PurchasingReference {
  documentKinds: CatalogOption[];
  standings: CatalogOption[];
  streetTypes: CatalogOption[];
  countries: CatalogOption[];
  currencies: CatalogOption[];
}

export const PurchasingService = {
  reference: async (): Promise<PurchasingReference> => {
    const response = await http.get<PurchasingReference>(`${base}/catalog`);
    return response.data;
  },
  voucherTypes: async (): Promise<NamedOption[]> => {
    const response = await http.get<NamedOption[]>(`${base}/voucher-types`);
    return response.data;
  },
  openVoucher: async (code: string, name: string): Promise<void> => {
    await http.post(`${base}/voucher-types`, { code, name });
  },
  retireVoucher: async (id: number): Promise<void> => {
    await http.post(`${base}/voucher-types/${id}/retire`);
  },
  paymentTerms: async (): Promise<NamedOption[]> => {
    const response = await http.get<NamedOption[]>(`${base}/payment-terms`);
    return response.data;
  },
  openTerm: async (code: string, name: string): Promise<void> => {
    await http.post(`${base}/payment-terms`, { code, name });
  },
  retireTerm: async (id: number): Promise<void> => {
    await http.post(`${base}/payment-terms/${id}/retire`);
  },
};
