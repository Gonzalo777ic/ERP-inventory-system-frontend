import { idempotentConfig } from "@/lib/idempotency";
import { http } from "../http";
import type { PurchaseOrder, PurchaseOrderPayload, OrderStatus } from "../../types";
import type { Supplier } from "../../types";
import type { Product } from "../../types";

const base = "/procurement/purchase-orders";

type MoneyWire = { amount: number; currency: string };
type DetailWire = {
  id: number; productId: number; productName: string; quantity: number; receivedQuantity: number;
  residualQuantity: number; unitCost: MoneyWire; leadTimeDays?: number | null; promisedDeliveryDate?: string | null;
};
type OrderWire = {
  id: number; legalEntityId: number; supplierId: number; supplierName: string; orderDate: string; deliveryDate: string;
  orderType: string; orderSubtype: string; businessUnitId: number; receiptWarehouseId: number; receptionMethod: string;
  receiptConditionId: number; voucherTypeId: number; paymentTermId: number; taxRateId: number; contact?: string | null;
  phone?: string | null; deliveryTimeLabel?: string | null; language?: string | null; reference?: string | null;
  economicConditions?: string | null; supplierAddress?: string | null; receiptAddress?: string | null; observations?: string | null;
  totalAmount: MoneyWire; status: OrderStatus; totalResidualQuantity?: number | null; lines: DetailWire[];
};

function supplierStub(id: number, name: string): Supplier {
  return { id, name, taxId: "", email: null, phone: null, address: null, contactName: null, countryCode: null, documentKind: null, standing: null, specialCode: null, mtcAuthorization: null, voucherTypeId: null, currencyCode: null, paymentTermId: null, taxRateId: null, streetType: null, streetName: null, streetNumber: null, apartment: null, district: null };
}

function productStub(id: number, name: string): Product {
  return { id, sku: "", name, brandId: 0, categoryId: 0, unitOfMeasureId: 0, price: 0, minStockThreshold: 0 };
}

function mapOrder(raw: OrderWire): PurchaseOrder {
  return {
    id: raw.id,
    legalEntityId: raw.legalEntityId,
    supplier: supplierStub(raw.supplierId, raw.supplierName),
    orderDate: raw.orderDate,
    approvalDate: null,
    deliveryDate: raw.deliveryDate,
    orderType: raw.orderType,
    orderSubtype: raw.orderSubtype,
    businessUnitId: raw.businessUnitId,
    receiptWarehouseId: raw.receiptWarehouseId,
    receptionMethod: raw.receptionMethod,
    receiptConditionId: raw.receiptConditionId,
    voucherTypeId: raw.voucherTypeId,
    paymentTermId: raw.paymentTermId,
    taxRateId: raw.taxRateId,
    contact: raw.contact ?? null,
    phone: raw.phone ?? null,
    deliveryTimeLabel: raw.deliveryTimeLabel ?? null,
    language: raw.language ?? null,
    reference: raw.reference ?? null,
    economicConditions: raw.economicConditions ?? null,
    supplierAddress: raw.supplierAddress ?? null,
    receiptAddress: raw.receiptAddress ?? null,
    observations: raw.observations ?? null,
    totalAmount: raw.totalAmount?.amount ?? 0,
    totalAmountCurrency: raw.totalAmount?.currency ?? "PEN",
    status: raw.status,
    totalResidualQuantity: raw.totalResidualQuantity ?? undefined,
    details: (raw.lines ?? []).map((line) => ({
      id: line.id,
      product: productStub(line.productId, line.productName),
      quantity: line.quantity,
      receivedQuantity: line.receivedQuantity,
      residualQuantity: line.residualQuantity,
      unitCost: line.unitCost?.amount ?? 0,
      leadTimeDays: line.leadTimeDays ?? null,
      promisedDeliveryDate: line.promisedDeliveryDate ?? null,
    })),
  };
}

function body(payload: PurchaseOrderPayload) {
  return {
    header: {
      legalEntityId: payload.legalEntityId,
      supplierId: payload.supplierId,
      orderDate: payload.orderDate,
      deliveryDate: payload.deliveryDate,
      orderType: payload.orderType,
      orderSubtype: payload.orderSubtype,
      businessUnitId: payload.businessUnitId,
      receiptWarehouseId: payload.receiptWarehouseId,
      receptionMethod: payload.receptionMethod,
      receiptConditionId: payload.receiptConditionId,
      voucherTypeId: payload.voucherTypeId,
      paymentTermId: payload.paymentTermId,
      taxRateId: payload.taxRateId,
      contact: payload.contact,
      phone: payload.phone,
      deliveryTimeLabel: payload.deliveryTimeLabel,
      language: payload.language,
      reference: payload.reference,
      economicConditions: payload.economicConditions,
      supplierAddress: payload.supplierAddress,
      receiptAddress: payload.receiptAddress,
      observations: payload.observations,
    },
    lines: payload.details.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
      unitCost: { amount: line.unitCost, currency: "PEN" },
      leadTimeDays: line.leadTimeDays,
      promisedDeliveryDate: line.promisedDeliveryDate,
    })),
  };
}

export { readApiError as readPurchaseOrderError } from "@/lib/apiError";

export const getPurchaseOrders = async (): Promise<PurchaseOrder[]> => (await http.get<OrderWire[]>(base)).data.map(mapOrder);
export const getPurchaseOrderById = async (id: number): Promise<PurchaseOrder> => mapOrder((await http.get<OrderWire>(`${base}/${id}`)).data);
export const createPurchaseOrder = async (payload: PurchaseOrderPayload): Promise<PurchaseOrder> => mapOrder((await http.post<OrderWire>(base, body(payload))).data);
export const updatePurchaseOrder = async (id: number, payload: PurchaseOrderPayload): Promise<PurchaseOrder> => mapOrder((await http.put<OrderWire>(`${base}/${id}`, body(payload))).data);
export const submitPurchaseOrder = async (id: number): Promise<PurchaseOrder> => mapOrder((await http.post<OrderWire>(`${base}/${id}/submit`)).data);
export const approvePurchaseOrder = async (id: number): Promise<PurchaseOrder> => mapOrder((await http.post<OrderWire>(`${base}/${id}/approve`)).data);
export const rejectApprovalPurchaseOrder = async (id: number): Promise<PurchaseOrder> => mapOrder((await http.post<OrderWire>(`${base}/${id}/reject-approval`)).data);
export const updateOrderStatus = async (id: number, currentStatus: OrderStatus, targetStatus: OrderStatus): Promise<PurchaseOrder> => {
  if (targetStatus === "PENDIENTE") return submitPurchaseOrder(id);
  if (targetStatus === "CANCELADO") return cancelPurchaseOrder(id);
  if (currentStatus === "PENDIENTE_APROBACION" && targetStatus === "CONFIRMADO") return approvePurchaseOrder(id);
  if (currentStatus === "PENDIENTE_APROBACION" && targetStatus === "RECHAZADO") return rejectApprovalPurchaseOrder(id);
  await http.patch(`/v1/purchase-orders/${id}/status`, { status: targetStatus });
  return getPurchaseOrderById(id);
};
export const cancelPurchaseOrder = async (id: number): Promise<PurchaseOrder> => mapOrder((await http.post<OrderWire>(`${base}/${id}/cancel`)).data);
export type ReceiptLinePayload = {
  detailId: number;
  quantity: number;
  lotNumber?: string | null;
  expirationDate?: string | null;
  serialNumbers?: string[];
};

export type ReceivePurchaseOrderPayload = {
  warehouseId: number;
  lines?: ReceiptLinePayload[];
  operationDate?: string;
  accountingPeriod?: string;
  localName?: string;
  documentType?: string;
  documentSeries?: string;
  documentNumber?: string;
  observations?: string;
  internalLocationId?: number | null;
};

export const receivePurchaseOrder = async (id: number, payload: ReceivePurchaseOrderPayload, idempotencyKey?: string): Promise<PurchaseOrder> =>
  mapOrder((await http.post<OrderWire>(`${base}/${id}/receive`, payload, idempotentConfig(idempotencyKey))).data);

export const reopenPurchaseOrderToDraft = async (id: number): Promise<PurchaseOrder> =>
  mapOrder((await http.post<OrderWire>(`${base}/${id}/reopen-draft`)).data);
