import type { LocationKind, OperationType } from "./stockOps";

export type LedgerMoney = { amount: number; currency: string };

export type ValuationMode = "PERPETUAL" | "PERIODIC";

export type ValuationLine = {
  productId: number;
  productSku: string;
  productName: string;
  warehouseId: number | null;
  quantity: number;
  unitCost: LedgerMoney;
  lineValue: LedgerMoney;
  inTransit: boolean;
};

export type ValuationSnapshot = {
  mode: ValuationMode;
  warehouseId: number | null;
  asOf: string | null;
  lines: ValuationLine[];
  totalQuantity: number;
  totalValue: LedgerMoney;
  totalsByCurrency: LedgerMoney[];
};

export type KardexRow = {
  movementId: number;
  date: string;
  operationType: OperationType;
  reason: string;
  referenceService: string | null;
  referenceId: number | null;
  lotNumber: string;
  serialNumber: string | null;
  internalLocationId: number | null;
  quantityIn: number;
  quantityOut: number;
  balance: number;
  unitCost: LedgerMoney;
  movementValue: LedgerMoney;
  averageCost: LedgerMoney;
  balanceValue: LedgerMoney;
  cancelled: boolean;
};

export type Kardex = {
  productId: number;
  productSku: string;
  productName: string;
  warehouseId: number;
  warehouseName: string;
  from: string | null;
  to: string | null;
  openingBalance: number;
  openingValue: LedgerMoney;
  totalIn: number;
  totalOut: number;
  closingBalance: number;
  averageCost: LedgerMoney;
  closingValue: LedgerMoney;
  rows: KardexRow[];
};

export type InternalLocation = {
  id: number;
  warehouseId: number;
  code: string;
  name: string;
  locationType: LocationKind;
  defaultForType: boolean;
};

export type TransferStatus = "DRAFT" | "SENT" | "IN_TRANSIT" | "RECEIVED" | "CANCELLED";

export type TransferLine = {
  id: number;
  productId: number;
  quantity: number;
  sourceQuantId: number | null;
  sourceLocationId: number | null;
  destinationLocationId: number | null;
  lotNumber: string | null;
  serialNumber: string | null;
  expirationDate: string | null;
  unitCost: LedgerMoney | null;
};

export type WarehouseTransfer = {
  id: number;
  code: string;
  sourceWarehouseId: number;
  destinationWarehouseId: number;
  status: TransferStatus;
  notes: string | null;
  carrierReference: string | null;
  createdAt: string;
  createdBy: string | null;
  sentAt: string | null;
  inTransitAt: string | null;
  receivedAt: string | null;
  cancelledAt: string | null;
  lines: TransferLine[];
};

export type CreateTransferRequest = {
  code: string;
  sourceWarehouseId: number;
  destinationWarehouseId: number;
  notes: string | null;
  lines: Array<{
    productId: number;
    quantity: number;
    sourceLocationId: number | null;
    destinationLocationId: number | null;
  }>;
};

export type ExpiryRow = {
  quantId: number;
  productId: number;
  productSku: string;
  productName: string;
  warehouseId: number;
  location: string;
  lotNumber: string;
  serialNumber: string | null;
  expirationDate: string;
  daysToExpiry: number;
  quantity: number;
  availableQuantity: number;
  unitCost: LedgerMoney;
  value: LedgerMoney;
  status: "EXPIRED" | "EXPIRING";
};

export type ExpiryReport = {
  today: string;
  horizonDays: number;
  expiredCount: number;
  expiringCount: number;
  totalsByCurrency: LedgerMoney[];
  rows: ExpiryRow[];
};

export type FefoSuggestion = {
  quantId: number;
  lotNumber: string;
  serialNumber: string | null;
  locationId: number;
  location: string;
  expirationDate: string | null;
  quantity: number;
  availableQuantity: number;
};

export type TraceStage =
  | "PURCHASE"
  | "VENDOR_RETURN"
  | "PRODUCTION"
  | "CONSUMPTION"
  | "TRANSFER"
  | "SALE"
  | "CUSTOMER_RETURN"
  | "DELIVERY"
  | "SCRAP"
  | "ADJUSTMENT"
  | "RECEIPT";

export type TraceCandidate = {
  productId: number;
  productSku: string;
  productName: string;
  lotNumber: string | null;
  serialNumber: string | null;
  expirationDate: string | null;
};

export type TraceEvent = {
  movementId: number;
  date: string;
  stage: TraceStage;
  operationType: OperationType;
  warehouseId: number;
  location: string | null;
  lotNumber: string;
  serialNumber: string | null;
  quantityChange: number;
  unitCost: LedgerMoney | null;
  reason: string;
  referenceService: string | null;
  referenceId: number | null;
  supplierName: string | null;
  cancelled: boolean;
};

export type Trace = {
  productId: number;
  productSku: string;
  productName: string;
  lotNumber: string | null;
  serialNumber: string | null;
  expirationDate: string | null;
  origin: TraceEvent | null;
  received: number;
  sold: number;
  onHand: number;
  serials: string[];
  stock: Array<{
    quantId: number;
    warehouseId: number;
    location: string;
    serialNumber: string | null;
    quantity: number;
    reservedQuantity: number;
  }>;
  events: TraceEvent[];
  relatedLots: Array<{
    manufacturingOrderId: number;
    component: boolean;
    productId: number;
    productSku: string;
    productName: string;
    lotNumber: string;
    serialNumber: string | null;
    quantity: number;
  }>;
};
