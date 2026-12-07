/**
 * Local shapes for MRP UI (BOM + manufacturing orders).
 * Quantities and scrap come from the service/fixtures — UI does not recalculate.
 */

export const MRP_DEFAULT_UOM = "UND" as const;

export type BomStatus = "ACTIVE" | "RETIRED";

export type ManufacturingOrderStatus =
  | "DRAFT"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "DONE"
  | "CANCELLED";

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
  deletedAt: string | null;
  deletedBy: string | null;
  updatedAt: string;
};

export type MoComponentLineResponse = {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  theoreticalQty: number;
  consumedQty: number;
  scrapQty: number;
  uom: string;
};

/** Documented scrap entry — libro; never physical delete */
export type ComponentScrapEntryResponse = {
  id: number;
  manufacturingOrderId: number;
  productId: number;
  productSku: string;
  productName: string;
  qty: number;
  uom: string;
  reason: string;
  recordedAt: string;
  recordedBy: string;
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
  warehouseCode: string;
  scheduledAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  components: MoComponentLineResponse[];
  scraps: ComponentScrapEntryResponse[];
};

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
  search?: string;
  includeRetired?: boolean;
};

export type MoListQuery = {
  search?: string;
  status?: ManufacturingOrderStatus | "OPEN" | "ALL";
};

export type RecordComponentScrapRequest = {
  productId: number;
  qty: number;
  reason: string;
};
