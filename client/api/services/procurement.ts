import { http } from "../http";
import {
  cancelPurchaseOrder,
  createPurchaseOrder,
  getPurchaseOrderById,
  getPurchaseOrders,
  receivePurchaseOrder,
  reopenPurchaseOrderToDraft,
  updateOrderStatus,
  updatePurchaseOrder,
  type ReceivePurchaseOrderPayload,
} from "./purchase-order";
import type {
  OrderStatus,
  PurchaseOrder,
  PurchaseOrderPayload,
} from "../../types/inventory/orders";
import {
  CLOSED_ORDER_STATUSES,
  OPEN_ORDER_STATUSES,
  OPEN_QUOTATION_STATUSES,
  PROCUREMENT_CURRENCY,
  RECEIVABLE_ORDER_STATUSES,
  type ProcurementPipelineCounts,
} from "../../types/inventory/procurement";
import type {
  Quotation,
  QuotationConversion,
  QuotationPayload,
  QuotationStatus,
} from "../../types/inventory/quotations";

const QUOTATIONS_URL = "/v1/quotations";

type MoneyWire = { amount: number; currency: string };

/** Mirrors QuotationDtos.QuotationResponse. */
type QuotationWire = {
  id: number;
  supplierId: number;
  supplierName: string | null;
  requirementId: number | null;
  requestDate: string | null;
  expirationDate: string | null;
  status: QuotationStatus;
  totalEstimated: MoneyWire | null;
  notes: string | null;
  lines: Array<{
    id: number;
    productId: number | null;
    productName: string | null;
    skuSuggestion: string | null;
    quantity: number;
    quotedPrice: MoneyWire | null;
    leadTimeDays: number | null;
    promisedDeliveryDate: string | null;
  }>;
};

/** QuotationController exposes one action endpoint per transition. */
const QUOTATION_ACTIONS: Partial<Record<QuotationStatus, string>> = {
  ENVIADO: "send",
  RESPONDIDO: "respond",
  APROBADO: "accept",
  RECHAZADO: "reject",
  CANCELADO: "cancel",
};

function toQuotation(raw: QuotationWire): Quotation {
  return {
    id: raw.id,
    supplier: {
      id: raw.supplierId,
      name: raw.supplierName ?? "",
      taxId: "",
      email: null,
      phone: null,
      address: null,
      contactName: null,
      countryCode: null,
      documentKind: null,
      standing: null,
      specialCode: null,
      mtcAuthorization: null,
      voucherTypeId: null,
      currencyCode: null,
      paymentTermId: null,
      taxRateId: null,
      streetType: null,
      streetName: null,
      streetNumber: null,
      apartment: null,
      district: null,
    },
    requirementId: raw.requirementId,
    requestDate: raw.requestDate ?? "",
    expirationDate: raw.expirationDate ?? undefined,
    status: raw.status,
    totalEstimated: raw.totalEstimated?.amount ?? 0,
    currency: raw.totalEstimated?.currency ?? PROCUREMENT_CURRENCY,
    notes: raw.notes ?? undefined,
    details: (raw.lines ?? []).map((line) => ({
      id: line.id,
      productName: line.productName ?? "",
      quantity: line.quantity,
      quotedPrice: line.quotedPrice?.amount ?? 0,
      skuSuggestion: line.skuSuggestion ?? undefined,
      leadTimeDays: line.leadTimeDays,
      promisedDeliveryDate: line.promisedDeliveryDate,
      product:
        line.productId != null
          ? {
              id: line.productId,
              sku: line.skuSuggestion ?? "",
              name: line.productName ?? "",
              brandId: 0,
              categoryId: 0,
              unitOfMeasureId: 0,
              price: 0,
              minStockThreshold: 0,
            }
          : null,
    })),
  };
}

function toLines(payload: QuotationPayload) {
  return payload.details.map((detail) => ({
    productId: detail.productId ?? null,
    productName: detail.productName,
    skuSuggestion: detail.skuSuggestion || null,
    quantity: detail.quantity,
    quotedPrice: { amount: detail.quotedPrice, currency: PROCUREMENT_CURRENCY },
    leadTimeDays: detail.leadTimeDays ?? null,
    promisedDeliveryDate: detail.promisedDeliveryDate ?? null,
  }));
}

async function fetchQuotations(
  supplierId?: number,
  requirementId?: number,
): Promise<Quotation[]> {
  const { data } = await http.get<QuotationWire[]>(QUOTATIONS_URL, {
    params: { supplierId, requirementId },
  });
  return data.map(toQuotation);
}

/** Client for the purchasing flow: RFQ → purchase order → receipt. */
export const ProcurementService = {
  async getFlowSummary(): Promise<ProcurementPipelineCounts> {
    return this.pipelineCounts();
  },

  async pipelineCounts(): Promise<ProcurementPipelineCounts> {
    const [orders, quotations] = await Promise.all([
      getPurchaseOrders(),
      fetchQuotations(),
    ]);
    return {
      rfqOpen: quotations.filter((q) => OPEN_QUOTATION_STATUSES.includes(q.status)).length,
      ordersOpen: orders.filter((o) => OPEN_ORDER_STATUSES.includes(o.status)).length,
      toReceive: orders.filter((o) => RECEIVABLE_ORDER_STATUSES.includes(o.status)).length,
      closed: orders.filter((o) => CLOSED_ORDER_STATUSES.includes(o.status)).length,
    };
  },

  async listOrders(filterSupplierId?: number): Promise<PurchaseOrder[]> {
    const orders = await getPurchaseOrders();
    if (filterSupplierId == null) return orders;
    return orders.filter((order) => order.supplier.id === filterSupplierId);
  },

  getOrder: getPurchaseOrderById,

  createOrder: createPurchaseOrder,

  updateOrder: (id: number, payload: PurchaseOrderPayload): Promise<PurchaseOrder> =>
    updatePurchaseOrder(id, payload),

  async updateOrderStatus(id: number, status: OrderStatus): Promise<PurchaseOrder> {
    if (status === "BORRADOR") return reopenPurchaseOrderToDraft(id);
    if (status === "COMPLETO") return this.receiveOrder(id);
    const current = await getPurchaseOrderById(id);
    return updateOrderStatus(id, current.status, status);
  },

  /** Receives goods into the order's receipt warehouse unless another is given. */
  async receiveOrder(
    id: number,
    payload?: ReceivePurchaseOrderPayload,
    idempotencyKey?: string,
  ): Promise<PurchaseOrder> {
    if (payload) return receivePurchaseOrder(id, payload, idempotencyKey);
    const order = await getPurchaseOrderById(id);
    return receivePurchaseOrder(id, { warehouseId: order.receiptWarehouseId }, idempotencyKey);
  },

  cancelOrder: cancelPurchaseOrder,

  listQuotations: fetchQuotations,

  async getQuotation(id: number): Promise<Quotation> {
    const { data } = await http.get<QuotationWire>(`${QUOTATIONS_URL}/${id}`);
    return toQuotation(data);
  },

  async createQuotation(payload: QuotationPayload): Promise<Quotation> {
    const { data } = await http.post<QuotationWire>(QUOTATIONS_URL, {
      supplierId: payload.supplierId,
      requirementId: payload.requirementId ?? null,
      requestDate: payload.requestDate || null,
      expirationDate: payload.expirationDate || null,
      notes: payload.notes ?? null,
      lines: toLines(payload),
    });
    return toQuotation(data);
  },

  async updateQuotation(id: number, payload: QuotationPayload): Promise<Quotation> {
    const { data } = await http.put<QuotationWire>(`${QUOTATIONS_URL}/${id}`, {
      notes: payload.notes ?? null,
      expirationDate: payload.expirationDate || null,
      lines: toLines(payload),
    });
    return toQuotation(data);
  },

  async changeQuotationStatus(id: number, status: string): Promise<Quotation> {
    const action = QUOTATION_ACTIONS[status as QuotationStatus];
    if (!action) {
      throw new Error(`No hay una acción para pasar la cotización a ${status}.`);
    }
    const { data } = await http.post<QuotationWire>(`${QUOTATIONS_URL}/${id}/${action}`);
    return toQuotation(data);
  },

  async convertQuotationToOrder(id: number): Promise<QuotationConversion> {
    const { data } = await http.post<QuotationConversion>(
      `${QUOTATIONS_URL}/${id}/convert-to-order`,
    );
    return data;
  },

  async linkQuotationProduct(
    quotationId: number,
    detailId: number,
    productId: number,
  ): Promise<Quotation> {
    const { data } = await http.put<QuotationWire>(
      `${QUOTATIONS_URL}/${quotationId}/details/${detailId}/link-product/${productId}`,
    );
    return toQuotation(data);
  },
};
