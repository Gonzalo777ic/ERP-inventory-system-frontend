import { http } from "../http";
import type {
  CreateTransferRequest,
  ExpiryReport,
  FefoSuggestion,
  InternalLocation,
  Kardex,
  Trace,
  TraceCandidate,
  ValuationMode,
  ValuationSnapshot,
  WarehouseTransfer,
} from "../../types/inventory/inventoryLedger";
import type { LocationKind, OperationType } from "../../types/inventory/stockOps";

const LOCATIONS = "/inventory/internal-locations";
const TRANSFERS = "/inventory/transfers";
const TRACE = "/inventory/traceability";

async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  return (await http.get<T>(url, { params })).data;
}

async function post<T>(url: string, body?: unknown): Promise<T> {
  return (await http.post<T>(url, body)).data;
}

export const InventoryLedgerService = {
  valuation: (params: { mode: ValuationMode; warehouseId?: number; asOf?: string }) =>
    get<ValuationSnapshot>("/inventory/valuation", params),

  kardex: (params: { productId: number; warehouseId: number; from?: string; to?: string }) =>
    get<Kardex>("/inventory/kardex", params),

  locations: (warehouseId: number) => get<InternalLocation[]>(LOCATIONS, { warehouseId }),
  ensureLocations: async (warehouseId: number) =>
    (await http.post<InternalLocation[]>(`${LOCATIONS}/defaults`, null, { params: { warehouseId } })).data,
  createLocation: (body: {
    warehouseId: number;
    code: string;
    name: string;
    locationType: LocationKind;
    defaultForType: boolean;
  }) => post<InternalLocation>(LOCATIONS, body),
  updateLocation: async (id: number, body: { code: string; name: string; defaultForType: boolean }) =>
    (await http.put<InternalLocation>(`${LOCATIONS}/${id}`, body)).data,
  retireLocation: async (id: number) => {
    await http.delete(`${LOCATIONS}/${id}`);
  },

  transfers: () => get<WarehouseTransfer[]>(TRANSFERS),
  createTransfer: (body: CreateTransferRequest) => post<WarehouseTransfer>(TRANSFERS, body),
  sendTransfer: (id: number) => post<WarehouseTransfer>(`${TRANSFERS}/${id}/send`),
  transitTransfer: (id: number, carrierReference: string | null) =>
    post<WarehouseTransfer>(`${TRANSFERS}/${id}/in-transit`, { carrierReference }),
  receiveTransfer: (id: number, destinationLocationId: number | null) =>
    post<WarehouseTransfer>(`${TRANSFERS}/${id}/receive`, { destinationLocationId }),
  cancelTransfer: (id: number) => post<WarehouseTransfer>(`${TRANSFERS}/${id}/cancel`),

  expiring: (params: { warehouseId?: number; days?: number }) => get<ExpiryReport>(`${TRACE}/expiring`, params),
  fefo: (params: {
    productId: number;
    warehouseId: number;
    locationId?: number;
    quantity: number;
    operationType?: OperationType;
  }) => get<FefoSuggestion[]>(`${TRACE}/fefo`, params),

  searchTrace: (term: string) => get<TraceCandidate[]>(`${TRACE}/search`, { term }),
  trace: (params: { productId: number; lotNumber?: string; serialNumber?: string }) =>
    get<Trace>(TRACE, params),
  setExpiration: async (body: { productId: number; lotNumber: string; expirationDate: string | null }) =>
    (await http.put<Trace>(`${TRACE}/expiration`, body)).data,
  lots: (productId: number) =>
    get<Array<{ id: number; lotNumber: string; expirationDate: string | null }>>("/inventory/lots", { productId }),
  serials: (productId: number) =>
    get<Array<{ id: number; lotId: number | null; serialNumber: string }>>("/inventory/serials", { productId }),
};
