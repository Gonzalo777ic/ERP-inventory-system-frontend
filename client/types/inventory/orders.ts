export type OrderStatus = 'BORRADOR' | 'PENDIENTE_APROBACION' | 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO' | 'PARCIAL' | 'COMPLETO' | 'CANCELADO';

export type PurchaseOrderDetail = {
  id: number;
  product: Product;
  quantity: number;
  receivedQuantity: number;
  residualQuantity: number;
  unitCost: number;
  leadTimeDays?: number | null;
  promisedDeliveryDate?: string | null;
};

import { Supplier } from "./masters";
import { Product } from "./products";

export type PurchaseOrder = {
  id: number;
  legalEntityId: number;
  supplier: Supplier;
  orderDate: string;
  approvalDate?: string | null;
  deliveryDate: string;
  orderType: string;
  orderSubtype: string;
  businessUnitId: number;
  receiptWarehouseId: number;
  receptionMethod: string;
  receiptConditionId: number;
  voucherTypeId: number;
  paymentTermId: number;
  taxRateId: number;
  contact?: string | null;
  phone?: string | null;
  deliveryTimeLabel?: string | null;
  language?: string | null;
  reference?: string | null;
  economicConditions?: string | null;
  supplierAddress?: string | null;
  receiptAddress?: string | null;
  observations?: string | null;
  totalAmount: number;
  totalAmountCurrency: string;
  status: OrderStatus;
  totalResidualQuantity?: number;
  details: PurchaseOrderDetail[];
};

export type PurchaseOrderDetailPayload = {
  productId: number;
  quantity: number;
  unitCost: number;
  leadTimeDays?: number | null;
  promisedDeliveryDate?: string | null;
};

export type PurchaseOrderPayload = {
  legalEntityId: number;
  supplierId: number;
  orderDate: string;
  deliveryDate: string;
  orderType: string;
  orderSubtype: string;
  businessUnitId: number;
  receiptWarehouseId: number;
  receptionMethod: string;
  receiptConditionId: number;
  voucherTypeId: number;
  paymentTermId: number;
  taxRateId: number;
  contact?: string | null;
  phone?: string | null;
  deliveryTimeLabel?: string | null;
  language?: string | null;
  reference?: string | null;
  economicConditions?: string | null;
  supplierAddress?: string | null;
  receiptAddress?: string | null;
  observations?: string | null;
  details: PurchaseOrderDetailPayload[];
};
