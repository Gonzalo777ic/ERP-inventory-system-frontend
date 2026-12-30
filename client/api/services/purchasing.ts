import { http } from "../http";

const base = "/v1/purchasing";

export interface CatalogOption { code: string; label: string; }
export interface NamedOption { id: number; code: string; name: string; }
export interface PurchasingReference {
  documentKinds: CatalogOption[];
  standings: CatalogOption[];
  streetTypes: CatalogOption[];
  countries: CatalogOption[];
  currencies: CatalogOption[];
  orderTypes: CatalogOption[];
  orderSubtypes: CatalogOption[];
  receptionMethods: CatalogOption[];
  supplierOnboarding?: SupplierOnboarding;
}

export interface SupplierOnboarding {
  rucLength: number;
  dniLength: number;
  rucModulus: number;
  rucWeights: number[];
  rucPrefixes: Record<string, string>;
  dniKind: string;
  countryCode: string;
  standing: string;
  currencyCode: string;
  voucherTypeId: number | null;
  paymentTermId: number | null;
  taxKind: string;
}

export const PurchasingService = {
  reference: async (): Promise<PurchasingReference> => (await http.get<PurchasingReference>(`${base}/catalog`)).data,
  voucherTypes: async (): Promise<NamedOption[]> => (await http.get<NamedOption[]>(`${base}/voucher-types`)).data,
  openVoucher: async (code: string, name: string): Promise<void> => { await http.post(`${base}/voucher-types`, { code, name }); },
  retireVoucher: async (id: number): Promise<void> => { await http.post(`${base}/voucher-types/${id}/retire`); },
  paymentTerms: async (): Promise<NamedOption[]> => (await http.get<NamedOption[]>(`${base}/payment-terms`)).data,
  openTerm: async (code: string, name: string): Promise<void> => { await http.post(`${base}/payment-terms`, { code, name }); },
  retireTerm: async (id: number): Promise<void> => { await http.post(`${base}/payment-terms/${id}/retire`); },
  receiptConditions: async (): Promise<NamedOption[]> => (await http.get<NamedOption[]>(`${base}/receipt-conditions`)).data,
  openReceiptCondition: async (code: string, name: string): Promise<void> => { await http.post(`${base}/receipt-conditions`, { code, name }); },
  retireReceiptCondition: async (id: number): Promise<void> => { await http.post(`${base}/receipt-conditions/${id}/retire`); },
};
