import type { AuditFields } from "@/types/audit";

/** DTOs de lectura del catálogo (/catalog/browse). Sin cantidades de inventario. */

export const CATALOG_CURRENCY = "PEN" as const;

export type CatalogProductType = "STORABLE" | "CONSUMABLE" | "SERVICE";

export type CatalogCostingMethod = "STANDARD" | "AVERAGE";

export type CatalogMoneyDto = {
  amount: number;
  currency: string;
};

export type CatalogAttributeValueDto = {
  attributeName: string;
  value: string;
};

export type CatalogVariantDto = {
  id: number;
  productId: number;
  sku: string;
  barcode: string | null;
  listPrice: CatalogMoneyDto;
  attributes: CatalogAttributeValueDto[];
  deletedAt: string | null;
};

export type CatalogProductSummaryDto = {
  id: number;
  sku: string;
  name: string;
  productType: CatalogProductType;
  brandId: number;
  brandName: string;
  categoryId: number;
  categoryName: string;
  unitOfMeasureId: number;
  unitOfMeasureName: string;
  listPrice: CatalogMoneyDto;
  imageUrl: string | null;
  variantCount: number;
  deletedAt: string | null;
};

export type CatalogProductDetailDto = CatalogProductSummaryDto & {
  barcode: string | null;
  costingMethod: CatalogCostingMethod;
  description: string | null;
  variants: CatalogVariantDto[];
} & AuditFields;

/** Respuesta de /catalog/product-masters y /inventory/products. */
export type ProductMasterDto = AuditFields & {
  id: number;
  sku: string;
  name: string;
  productType: CatalogProductType;
  barcode: string | null;
  brandId: number;
  categoryId: number;
  unitOfMeasureId: number;
  listPrice: CatalogMoneyDto;
  minStockThreshold: number | null;
  costingMethod: CatalogCostingMethod;
  imageUrl: string | null;
};

export type CatalogVariantFilter = "ALL" | "WITH" | "WITHOUT";

export type CatalogPageItemDto = ProductMasterDto & {
  variantCount: number;
  deletedAt: string | null;
};

export type CatalogListFilters = {
  search: string;
  productType: CatalogProductType | "ALL";
  brandId: number | "ALL";
  categoryId: number | "ALL";
  variants: CatalogVariantFilter;
  includeRetired: boolean;
};

export type CatalogFilterOption = {
  id: number;
  name: string;
};
