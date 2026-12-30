/**
 * Shapes for the MRP UI (BOM + manufacturing orders).
 * Quantities come from the inventory API — UI does not recalculate.
 */

/** Mirrors inventory `BomStatus`. */
export type BomStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export type ManufacturingOrderStatus =
  | "DRAFT"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "DONE"
  | "CANCELLED";

export const OPEN_MO_STATUSES: readonly ManufacturingOrderStatus[] = [
  "DRAFT",
  "CONFIRMED",
  "IN_PROGRESS",
];

export type BomComponentResponse = {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  /** Theoretical qty per finished unit (domain output) */
  qtyPerUnit: number;
  uom: string;
};

export type BomResponse = {
  id: number;
  code: string;
  name: string;
  productId: number;
  productSku: string;
  productName: string;
  /** Finished product qty the BOM yields */
  productQty: number;
  uom: string;
  status: BomStatus;
  components: BomComponentResponse[];
};

export type MoMoney = { amount: number; currency: string };

export type MoComponentLineResponse = {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  theoreticalQty: number;
  consumedQty: number;
  scrappedQty: number;
  consumptionRecorded: boolean;
  uom: string;
};

export type MoMaterialEntryKind = "CONSUMPTION" | "SCRAP";

export type MoMaterialEntry = {
  id: number;
  componentLineId: number;
  productId: number;
  productSku: string;
  productName: string;
  uom: string;
  kind: MoMaterialEntryKind;
  quantity: number;
  unitCost: MoMoney;
  totalCost: MoMoney;
  reason: string | null;
  recordedAt: string;
  recordedBy: string;
};

export type MoLineCost = {
  componentLineId: number;
  plannedUnitCost: MoMoney;
  plannedCost: MoMoney;
  consumptionCost: MoMoney;
  scrapCost: MoMoney;
  actualCost: MoMoney;
  variance: MoMoney;
  quantityVariance: number;
};

export type MoCostComparison = {
  plannedCost: MoMoney;
  consumptionCost: MoMoney;
  scrapCost: MoMoney;
  actualCost: MoMoney;
  variance: MoMoney;
  variancePercent: number | null;
  plannedUnitCost: MoMoney;
  actualUnitCost: MoMoney;
  lines: MoLineCost[];
};

export type ManufacturingOrderResponse = {
  id: number;
  name: string;
  bomId: number;
  bomCode: string;
  productId: number;
  productSku: string;
  productName: string;
  qtyToProduce: number;
  qtyProduced: number;
  uom: string;
  status: ManufacturingOrderStatus;
  warehouseId: number;
  warehouseCode: string;
  notes: string | null;
  legalEntityId: number | null;
  cycle: number | null;
  cycleLabel: string | null;
  clientId: number | null;
  salesOrderRef: string | null;
  createdAt: string | null;
  confirmedAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  cancelledAt: string | null;
  cancellable: boolean;
  componentsConsumed: boolean;
  components: MoComponentLineResponse[];
  materialEntries: MoMaterialEntry[];
  costComparison: MoCostComparison | null;
};

export type ReviseMoRequest = {
  quantityToProduce: number;
  notes: string | null;
  cycle: number | null;
  clientId: number | null;
  salesOrderRef: string | null;
};

export type CreateMoRequest = ReviseMoRequest & {
  code: string;
  bomId: number;
  warehouseId: number;
  legalEntityId: number | null;
};

export type MoMaterialEntryRequest = {
  componentLineId: number;
  quantity: number;
  reason: string | null;
};

export type MoCycle = { value: number; label: string };

export type MoTransition = "confirm" | "start" | "consume" | "produce" | "cancel";

export type MrpHubSummary = {
  bomActive: number;
  bomRetired: number;
  moDraft: number;
  moOpen: number;
  moDone: number;
  moCancelled: number;
  scrapEntries: number;
};

/** Producto terminado observable en MRP (con o sin receta). */
export type MrpFinishedProduct = {
  productId: number;
  sku: string;
  name: string;
  productType: string;
  hasActiveRecipe: boolean;
  activeBomId: number | null;
  activeBomCode: string | null;
  recipeComponentCount: number;
  onHandQuantity: number;
};

export type MrpFinishedProductList = {
  lookbackMonthsHint: number;
  products: MrpFinishedProduct[];
};

export type SalesProductProjection = {
  productId: number;
  quantitySold: number;
  averageMonthly: number;
  projectedNextMonth: number;
};

export type SalesProjectionResponse = {
  lookbackMonths: number;
  fromInclusive: string;
  toExclusive: string;
  products: SalesProductProjection[];
};

export type MrpReplenishmentPlanRequest = {
  finishedDemands: Array<{ productId: number; projectedQuantity: number }>;
};

export type MrpFinishedPlanLine = {
  productId: number;
  sku: string;
  name: string;
  bomId: number | null;
  bomCode: string | null;
  projectedQuantity: number;
  hasRecipe: boolean;
};

export type MrpComponentWearLine = {
  productId: number;
  sku: string;
  name: string;
  requiredQuantity: number;
  onHandQuantity: number;
  shortageQuantity: number;
};

export type MrpReplenishmentPlan = {
  lookbackMonthsHint: number;
  finished: MrpFinishedPlanLine[];
  components: MrpComponentWearLine[];
};

export type CreateBomRequest = {
  code: string;
  productId: number;
  outputQuantity: number;
  notes?: string;
  lines: Array<{
    componentProductId: number;
    quantityPer: number;
    childBomId?: number | null;
    notes?: string | null;
  }>;
};

export type BomListQuery = {
  productId?: number;
  search?: string;
  includeRetired?: boolean;
};

export type MoListQuery = {
  search?: string;
  legalEntityId?: number;
  status?: ManufacturingOrderStatus | "OPEN" | "ALL";
};
