import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { SalesProjectionResponse } from "../../types/inventory/mrp";

const projectionUrl = () => `${storeApiBase()}/sales/projection/products`;

/**
 * Proyección de ventas. La ventana (meses) la publica el comercial en la respuesta.
 */
export const SalesProjectionService = {
  async listProductProjection(): Promise<SalesProjectionResponse> {
    const { data } = await httpStore.get<SalesProjectionResponse>(projectionUrl());
    return data;
  },
};
