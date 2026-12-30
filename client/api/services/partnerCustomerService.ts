import type { AuditFields } from "@/types/audit";
import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import { fetchAllCommercialPages } from "./commercialApi";
import { PartnerService, partnerQueryKeys } from "./partnerService";
import type { PartnerPageItem, PartnerType } from "@/types/partner";
import type { PageQuery, PageResponse } from "@/types/pagination";
import type { CodeLabel, NamedCatalog, SalesClientWrite } from "./salesClientService";

const customersUrl = (suffix = "") => `${storeApiBase()}/partners/customers${suffix}`;
const paymentTermsUrl = () => `${storeApiBase()}/partners/payment-terms`;

export const PARTNER_CUSTOMER_STALE_MS = 30_000;
const CUSTOMER_TYPE: PartnerType = "CUSTOMER";

export const partnerCustomerQueryKeys = {
  all: [...partnerQueryKeys.all, "customers"] as const,
  list: () => [...partnerCustomerQueryKeys.all, "list"] as const,
  page: () => [...partnerCustomerQueryKeys.all, "page"] as const,
  detail: (id: number) => [...partnerCustomerQueryKeys.all, "detail", id] as const,
  catalog: () => [...partnerCustomerQueryKeys.all, "catalog"] as const,
  paymentTerms: () => [...partnerQueryKeys.all, "payment-terms"] as const,
};

/** Ficha unificada de cliente. {@code id} es el id del Partner. */
export type PartnerCustomer = {
  [K in keyof SalesClientWrite]: K extends "legalName" ? string : SalesClientWrite[K] | null;
} & {
  id: number;
  phone: string | null;
  address: string | null;
  profileComplete: boolean;
  active: boolean;
} & AuditFields;

export interface CustomerDocumentKind extends CodeLabel {
  naturalPerson: boolean;
}

export interface PartnerCustomerCatalog {
  documentKinds: CustomerDocumentKind[];
  orderTypes: CodeLabel[];
  commerceMethods: CodeLabel[];
}

export const PartnerCustomerService = {
  list: () => fetchAllCommercialPages<PartnerCustomer>(customersUrl()),

  page: (query: PageQuery): Promise<PageResponse<PartnerPageItem>> =>
    PartnerService.page({ ...query, type: CUSTOMER_TYPE }),

  get: async (id: number): Promise<PartnerCustomer> =>
    (await httpStore.get<PartnerCustomer>(customersUrl(`/${id}`))).data,

  create: async (payload: SalesClientWrite): Promise<PartnerCustomer> =>
    (await httpStore.post<PartnerCustomer>(customersUrl(), payload)).data,

  update: async (id: number, payload: SalesClientWrite): Promise<PartnerCustomer> =>
    (await httpStore.put<PartnerCustomer>(customersUrl(`/${id}`), payload)).data,

  retire: async (id: number): Promise<void> => {
    await httpStore.post(customersUrl(`/${id}/retire`));
  },

  catalog: async (): Promise<PartnerCustomerCatalog> =>
    (await httpStore.get<PartnerCustomerCatalog>(customersUrl("/catalog"))).data,

  paymentTerms: async (): Promise<NamedCatalog[]> =>
    (await httpStore.get<NamedCatalog[]>(paymentTermsUrl())).data,
};
