import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { PaymentMethodRequest, TreasuryPaymentMethod } from "../../types/cash/session";
import type { TreasuryCatalogItem } from "../../types/cash/treasury";
import { unwrap } from "./cashSessionService";

const paymentMethodsUrl = (suffix = "") => `${storeApiBase()}/treasury/payment-methods${suffix}`;

/** Cliente único del catálogo de métodos de pago de tesorería. */
export const PaymentMethodService = {
  getAll: (): Promise<TreasuryPaymentMethod[]> =>
    unwrap(httpStore.get<TreasuryPaymentMethod[]>(paymentMethodsUrl())),

  listKinds: (): Promise<TreasuryCatalogItem[]> =>
    unwrap(httpStore.get<TreasuryCatalogItem[]>(paymentMethodsUrl("/kinds"))),

  create: (data: PaymentMethodRequest): Promise<TreasuryPaymentMethod> =>
    unwrap(httpStore.post<TreasuryPaymentMethod>(paymentMethodsUrl(), data)),

  update: (id: number, data: PaymentMethodRequest): Promise<TreasuryPaymentMethod> =>
    unwrap(httpStore.put<TreasuryPaymentMethod>(paymentMethodsUrl(`/${id}`), data)),

  retire: async (id: number): Promise<void> => {
    await unwrap(httpStore.post<void>(paymentMethodsUrl(`/${id}/retire`)));
  },
};
