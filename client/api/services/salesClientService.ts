import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";

const clientsUrl = (suffix = "") => `${storeApiBase()}/sales/clients${suffix}`;
const sectorsUrl = (suffix = "") => `${storeApiBase()}/sales/client-sectors${suffix}`;
const priceListsUrl = (suffix = "") => `${storeApiBase()}/partners/price-lists${suffix}`;

export interface SalesClient {
  id: number;
  countryCode: string;
  documentKind: string;
  documentNumber: string;
  legalName: string;
  tradeName: string | null;
  paternalSurname: string | null;
  maternalSurname: string | null;
  salespersonUserId: number | null;
  salespersonName: string | null;
  sectorId: number;
  subsectorId: number;
  priceListId: number;
  orderType: string;
  email: string | null;
  code: string | null;
  currencyCode: string;
  paymentTermId: number;
  commerceMethod: string;
  streetType: string;
  streetName: string;
  streetNumber: string;
  apartment: string | null;
  district: string;
  observations: string | null;
  active: boolean;
}

export type SalesClientWrite = Omit<SalesClient, "id" | "active">;

export interface NamedCatalog {
  id: number;
  code: string;
  name: string;
}

export interface ClientSector extends NamedCatalog {}

export interface ClientSubsector extends NamedCatalog {
  sectorId: number;
}

export interface ClientPriceList {
  id: number;
  catalogPriceListId: number | null;
  code: string;
  name: string;
}

export interface CodeLabel {
  code: string;
  label: string;
}

export { readApiError as readSalesClientError } from "@/lib/apiError";

/** Proyección heredada de clientes; manufactura conserva estos ids. */
export const SalesClientService = {
  list: async (): Promise<SalesClient[]> => {
    const response = await httpStore.get<SalesClient[]>(clientsUrl());
    return response.data;
  },
};

export const ClientSectorService = {
  listSectors: async (): Promise<ClientSector[]> => {
    const response = await httpStore.get<ClientSector[]>(sectorsUrl());
    return response.data;
  },

  createSector: async (code: string, name: string): Promise<ClientSector> => {
    const response = await httpStore.post<ClientSector>(sectorsUrl(), { code, name });
    return response.data;
  },

  retireSector: async (id: number): Promise<void> => {
    await httpStore.post(sectorsUrl(`/${id}/retire`));
  },

  listSubsectors: async (sectorId?: number): Promise<ClientSubsector[]> => {
    const response = await httpStore.get<ClientSubsector[]>(sectorsUrl("/subsectors"), {
      params: sectorId != null ? { sectorId } : undefined,
    });
    return response.data;
  },

  createSubsector: async (
    sectorId: number,
    code: string,
    name: string,
  ): Promise<ClientSubsector> => {
    const response = await httpStore.post<ClientSubsector>(sectorsUrl("/subsectors"), {
      sectorId,
      code,
      name,
    });
    return response.data;
  },

  retireSubsector: async (id: number): Promise<void> => {
    await httpStore.post(sectorsUrl(`/subsectors/${id}/retire`));
  },
};

export const ClientPriceListService = {
  list: async (): Promise<ClientPriceList[]> => {
    const response = await httpStore.get<ClientPriceList[]>(priceListsUrl());
    return response.data;
  },

  create: async (code: string, name: string): Promise<ClientPriceList> => {
    const response = await httpStore.post<ClientPriceList>(priceListsUrl(), {
      catalogPriceListId: null,
      code,
      name,
    });
    return response.data;
  },

  retire: async (id: number): Promise<void> => {
    await httpStore.post(priceListsUrl(`/${id}/retire`));
  },
};
