import { idempotentConfig } from "@/lib/idempotency";
import { storeApiBase } from "../apiBases";
import { http } from "../http";
import { httpStore } from "../httpStore";
import type { TreasuryPaymentMethod } from "../../types/cash/session";
import type {
  PosCatalogPage,
  PosConfigCreateRequest,
  PosConfigResponse,
  PosConfigUpdateRequest,
  PosPageResponse,
  PosPricedProduct,
  PosPriceListOption,
  PosReturnCreateRequest,
  PosReturnResponse,
  PosTaxRate,
  PosTicketAddLineRequest,
  PosTicketAddPaymentRequest,
  PosTicketCheckoutRequest,
  PosTicketOpenRequest,
  PosTicketPreviewRequest,
  PosTicketResponse,
  PosTicketStatus,
  PosTicketVoidRequest,
} from "../../types/pos/ticket";
import { CashSessionService, NEWEST_FIRST, fetchAllPages, unwrap } from "./cashSessionService";

const posUrl = (suffix: string) => `${storeApiBase()}/pos${suffix}`;
const ticketsUrl = (suffix = "") => posUrl(`/tickets${suffix}`);
const configsUrl = (suffix = "") => posUrl(`/configs${suffix}`);
const returnsUrl = (suffix = "") => posUrl(`/returns${suffix}`);

const CATALOG_PRODUCTS_PATH = "/catalog/products";
const CATALOG_PAGE_SIZE = 12;
const LIST_PAGE_SIZE = 20;

export const PosService = {
  listCatalog: (search: string, page: number): Promise<PosCatalogPage> =>
    unwrap(
      http.get<PosCatalogPage>(CATALOG_PRODUCTS_PATH, {
        params: { search, page, size: CATALOG_PAGE_SIZE },
      }),
    ),

  listPrices: (posConfigId: number, productIds: number[]): Promise<PosPricedProduct[]> =>
    unwrap(
      httpStore.get<PosPricedProduct[]>(ticketsUrl("/prices"), {
        params: { posConfigId, productIds: productIds.join(",") },
      }),
    ),

  listPaymentMethods: (): Promise<TreasuryPaymentMethod[]> =>
    CashSessionService.listPaymentMethods(),

  listTaxRates: (): Promise<PosTaxRate[]> =>
    unwrap(httpStore.get<PosTaxRate[]>(`${storeApiBase()}/store/tax-rates`)),

  listPriceLists: (): Promise<PosPriceListOption[]> =>
    unwrap(httpStore.get<PosPriceListOption[]>(`${storeApiBase()}/partners/price-lists`)),

  listConfigs: (): Promise<PosConfigResponse[]> => fetchAllPages<PosConfigResponse>(configsUrl()),

  getConfig: (id: number): Promise<PosConfigResponse> =>
    unwrap(httpStore.get<PosConfigResponse>(configsUrl(`/${id}`))),

  createConfig: (payload: PosConfigCreateRequest): Promise<PosConfigResponse> =>
    unwrap(httpStore.post<PosConfigResponse>(configsUrl(), payload)),

  updateConfig: (id: number, payload: PosConfigUpdateRequest): Promise<PosConfigResponse> =>
    unwrap(httpStore.put<PosConfigResponse>(configsUrl(`/${id}`), payload)),

  retireConfig: async (id: number): Promise<void> => {
    await unwrap(httpStore.post<void>(configsUrl(`/${id}/retire`)));
  },

  listTickets: (
    posConfigId: number,
    page: number,
    status?: PosTicketStatus,
  ): Promise<PosPageResponse<PosTicketResponse>> =>
    unwrap(
      httpStore.get<PosPageResponse<PosTicketResponse>>(ticketsUrl(), {
        params: { posConfigId, status, page, size: LIST_PAGE_SIZE, sort: NEWEST_FIRST },
      }),
    ),

  getTicket: (id: number): Promise<PosTicketResponse> =>
    unwrap(httpStore.get<PosTicketResponse>(ticketsUrl(`/${id}`))),

  previewTicket: (payload: PosTicketPreviewRequest): Promise<PosTicketResponse> =>
    unwrap(httpStore.post<PosTicketResponse>(ticketsUrl("/preview"), payload)),

  checkoutTicket: (payload: PosTicketCheckoutRequest, idempotencyKey?: string): Promise<PosTicketResponse> =>
    unwrap(httpStore.post<PosTicketResponse>(ticketsUrl("/checkout"), payload, idempotentConfig(idempotencyKey))),

  openTicket: (payload: PosTicketOpenRequest): Promise<PosTicketResponse> =>
    unwrap(httpStore.post<PosTicketResponse>(ticketsUrl(), payload)),

  addTicketLine: (id: number, payload: PosTicketAddLineRequest): Promise<PosTicketResponse> =>
    unwrap(httpStore.post<PosTicketResponse>(ticketsUrl(`/${id}/lines`), payload)),

  addTicketPayment: (id: number, payload: PosTicketAddPaymentRequest): Promise<PosTicketResponse> =>
    unwrap(httpStore.post<PosTicketResponse>(ticketsUrl(`/${id}/payments`), payload)),

  postTicket: (id: number, idempotencyKey?: string): Promise<PosTicketResponse> =>
    unwrap(httpStore.post<PosTicketResponse>(ticketsUrl(`/${id}/post`), undefined, idempotentConfig(idempotencyKey))),

  voidTicket: (id: number, payload: PosTicketVoidRequest): Promise<PosTicketResponse> =>
    unwrap(httpStore.post<PosTicketResponse>(ticketsUrl(`/${id}/void`), payload)),

  listReturns: (
    posConfigId: number,
    page: number,
    ticketId?: number,
  ): Promise<PosPageResponse<PosReturnResponse>> =>
    unwrap(
      httpStore.get<PosPageResponse<PosReturnResponse>>(returnsUrl(), {
        params: { posConfigId, ticketId, page, size: LIST_PAGE_SIZE, sort: NEWEST_FIRST },
      }),
    ),

  listReturnsByTicket: (ticketId: number): Promise<PosReturnResponse[]> =>
    unwrap(httpStore.get<PosReturnResponse[]>(returnsUrl(`/by-ticket/${ticketId}`))),

  getReturn: (id: number): Promise<PosReturnResponse> =>
    unwrap(httpStore.get<PosReturnResponse>(returnsUrl(`/${id}`))),

  createReturn: (payload: PosReturnCreateRequest): Promise<PosReturnResponse> =>
    unwrap(httpStore.post<PosReturnResponse>(returnsUrl(), payload)),

  confirmReturn: (id: number): Promise<PosReturnResponse> =>
    unwrap(httpStore.post<PosReturnResponse>(returnsUrl(`/${id}/confirm`))),

  cancelReturn: (id: number): Promise<PosReturnResponse> =>
    unwrap(httpStore.post<PosReturnResponse>(returnsUrl(`/${id}/cancel`))),
};
