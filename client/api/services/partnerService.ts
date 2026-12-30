import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import { pageFetcher } from "../pagination";
import { fetchAllCommercialPages, type CommercialCatalogItem } from "./commercialApi";
import type {
  PartnerCreateRequest,
  PartnerDocumentTypeView,
  PartnerNameResponse,
  PartnerPageItem,
  PartnerResponse,
  PartnerType,
  PartnerUpdateRequest,
} from "../../types/partner";

const NAME_LOOKUP_BATCH_SIZE = 100;

export const partnerQueryKeys = {
  all: ["partners"] as const,
  list: () => [...partnerQueryKeys.all, "list"] as const,
  types: () => [...partnerQueryKeys.all, "types"] as const,
  documentTypes: () => [...partnerQueryKeys.all, "document-types"] as const,
  categories: () => [...partnerQueryKeys.all, "categories"] as const,
};

const partnersUrl = (suffix = "") => `${storeApiBase()}/partners${suffix}`;

export const PartnerService = {
  async list(type?: PartnerType): Promise<PartnerResponse[]> {
    return fetchAllCommercialPages<PartnerResponse>(partnersUrl(), { type });
  },

  page: pageFetcher<PartnerPageItem>(httpStore, () => partnersUrl("/page")),

  async listCategories(): Promise<NonNullable<PartnerResponse["category"]>[]> {
    const { data } = await httpStore.get<NonNullable<PartnerResponse["category"]>[]>(partnersUrl("/categories"));
    return data;
  },

  async listTypes(): Promise<CommercialCatalogItem[]> {
    const { data } = await httpStore.get<CommercialCatalogItem[]>(partnersUrl("/types"));
    return data;
  },

  async listDocumentTypes(): Promise<PartnerDocumentTypeView[]> {
    const { data } = await httpStore.get<PartnerDocumentTypeView[]>(
      partnersUrl("/document-types"),
    );
    return data;
  },

  async getById(id: number): Promise<PartnerResponse> {
    const { data } = await httpStore.get<PartnerResponse>(partnersUrl(`/${id}`));
    return data;
  },

  async create(payload: PartnerCreateRequest): Promise<PartnerResponse> {
    const { data } = await httpStore.post<PartnerResponse>(partnersUrl(), payload);
    return data;
  },

  async update(id: number, payload: PartnerUpdateRequest): Promise<PartnerResponse> {
    const { data } = await httpStore.put<PartnerResponse>(partnersUrl(`/${id}`), payload);
    return data;
  },

  /** Soft-delete (dar de baja). The backend answers 204. */
  async retire(id: number): Promise<void> {
    await httpStore.post(partnersUrl(`/${id}/retire`));
  },

  async namesById(ids: number[]): Promise<Map<number, string>> {
    const unique = Array.from(new Set(ids));
    const batches: number[][] = [];
    for (let i = 0; i < unique.length; i += NAME_LOOKUP_BATCH_SIZE) {
      batches.push(unique.slice(i, i + NAME_LOOKUP_BATCH_SIZE));
    }
    const results = await Promise.all(
      batches.map(async (batch) => {
        const { data } = await httpStore.get<PartnerNameResponse[]>(partnersUrl("/names"), {
          params: { ids: batch.join(",") },
        });
        return data;
      }),
    );
    return new Map(results.flat().map((row) => [row.id, row.name]));
  },
};

/** Adds the partner name to records that only carry partnerId. */
export async function withPartnerNames<T extends { partnerId: number }>(
  records: T[],
): Promise<(T & { partnerName: string | null })[]> {
  const names = await PartnerService.namesById(records.map((record) => record.partnerId));
  return records.map((record) => ({
    ...record,
    partnerName: names.get(record.partnerId) ?? null,
  }));
}

export function partnerLabel(record: { partnerId: number; partnerName: string | null }): string {
  return record.partnerName ?? `Partner #${record.partnerId}`;
}
