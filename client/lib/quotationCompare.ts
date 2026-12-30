import type { Quotation, QuotationStatus } from "../types/inventory/quotations";
import { PROCUREMENT_CURRENCY } from "../types/inventory/procurement";

type MoneyWire = { amount: number; currency: string };

/** Mirrors QuotationComparisonDtos.ComparisonResponse. */
export type QuotationComparison = {
  quotationIds: number[];
  products: Array<{
    productId: number | null;
    productName: string | null;
    offers: Array<{
      quotationId: number;
      supplierId: number;
      supplierName: string | null;
      quantity: number;
      unitPrice: MoneyWire;
    }>;
    bestQuotationId: number | null;
    bestSupplierId: number | null;
    bestUnitPrice: MoneyWire | null;
  }>;
};

/** Statuses that carry comparable supplier prices for RFQ lines. */
export const COMPARABLE_QUOTATION_STATUSES: readonly QuotationStatus[] = [
  "ENVIADO",
  "RESPONDIDO",
  "APROBADO",
] as const;

/** Minimum number of quotations required by the comparison endpoint. */
export const MIN_COMPARE_QUOTATIONS = 2;

export type CompareSupplierColumn = {
  quotationId: number;
  supplierId: number;
  supplierName: string;
  status: QuotationStatus;
  requestDate: string;
  expirationDate?: string;
  totalEstimated: number;
  currency: string;
};

export type CompareCell = {
  quotationId: number;
  supplierId: number;
  quantity: number;
  unitPrice: number;
  currency: string;
};

export type CompareProductRow = {
  key: string;
  productId: number | null;
  productName: string;
  sku: string | null;
  cellsByQuotationId: Record<number, CompareCell>;
  bestUnitPrice: number | null;
  bestQuotationIds: number[];
};

export type QuotationCompareMatrix = {
  columns: CompareSupplierColumn[];
  rows: CompareProductRow[];
};

export function isComparableStatus(status: QuotationStatus): boolean {
  return COMPARABLE_QUOTATION_STATUSES.includes(status);
}

export function filterComparableQuotations(
  quotations: Quotation[],
): Quotation[] {
  return quotations.filter((q) => isComparableStatus(q.status));
}

/** Lays out the server comparison as a product × supplier matrix. */
export function buildQuotationCompareMatrix(
  quotations: Quotation[],
  comparison: QuotationComparison | undefined,
): QuotationCompareMatrix {
  if (!comparison) return { columns: [], rows: [] };

  const included = new Set(comparison.quotationIds);
  const columns: CompareSupplierColumn[] = quotations
    .filter((q) => included.has(q.id))
    .map((q) => ({
      quotationId: q.id,
      supplierId: q.supplier.id,
      supplierName: q.supplier.name,
      status: q.status,
      requestDate: q.requestDate,
      expirationDate: q.expirationDate,
      totalEstimated: q.totalEstimated,
      currency: q.currency ?? PROCUREMENT_CURRENCY,
    }));

  const rows = comparison.products.map((product, index): CompareProductRow => {
    const cellsByQuotationId: Record<number, CompareCell> = {};
    for (const offer of product.offers) {
      // Offers arrive ranked by price; keep the first one per quotation.
      if (cellsByQuotationId[offer.quotationId]) continue;
      cellsByQuotationId[offer.quotationId] = {
        quotationId: offer.quotationId,
        supplierId: offer.supplierId,
        quantity: offer.quantity,
        unitPrice: offer.unitPrice.amount,
        currency: offer.unitPrice.currency,
      };
    }
    const sku =
      product.productId == null
        ? null
        : quotations
            .flatMap((q) => q.details)
            .find((d) => d.product?.id === product.productId && d.skuSuggestion)
            ?.skuSuggestion ?? null;
    return {
      key: product.productId != null ? `product:${product.productId}` : `line:${index}`,
      productId: product.productId,
      productName: product.productName ?? "",
      sku,
      cellsByQuotationId,
      bestUnitPrice: product.bestUnitPrice?.amount ?? null,
      bestQuotationIds: product.bestQuotationId != null ? [product.bestQuotationId] : [],
    };
  });

  rows.sort((a, b) => a.productName.localeCompare(b.productName, "es"));
  return { columns, rows };
}
