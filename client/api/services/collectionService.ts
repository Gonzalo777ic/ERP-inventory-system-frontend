import { idempotentConfig } from "@/lib/idempotency";
import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import { Collection, CollectionPayload } from "../../types/inventory/collections";

const collectionsUrl = (suffix = "") => `${storeApiBase()}/store/collections${suffix}`;

export const CollectionService = {
  

  getAll: async (): Promise<Collection[]> => {
    const response = await httpStore.get<Collection[]>(collectionsUrl());
    return response.data;
  },


  getBySaleId: async (saleId: number): Promise<Collection[]> => {
    const response = await httpStore.get<Collection[]>(`${collectionsUrl()}/sale/${saleId}`);
    return response.data;
  },


  create: async (data: CollectionPayload, idempotencyKey?: string): Promise<Collection> => {
    const response = await httpStore.post<Collection>(collectionsUrl(), data, idempotentConfig(idempotencyKey));
    return response.data;
  },
  

  cancel: async (id: number): Promise<Collection> => {
    const response = await httpStore.post<Collection>(collectionsUrl(`/${id}/cancel`));
    return response.data;
  }
};