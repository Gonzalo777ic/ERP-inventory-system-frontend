import type { AuditFields } from "@/types/audit";
import { http } from "../http";
import { pageFetcher } from "../pagination";
import type {
  CatalogFilterOption,
  CatalogListFilters,
  CatalogPageItemDto,
  CatalogProductDetailDto,
  CatalogProductSummaryDto,
} from "../../types/inventory/catalog";

const BROWSE_PATH = "/catalog/browse";
const PRODUCT_MASTERS_PATH = "/catalog/product-masters";
const VARIANTS_PATH = "/catalog/products";
const UNITS_PATH = "/catalog/units-of-measure";
const FILTER_ALL = "ALL";

function optional<T>(value: T | typeof FILTER_ALL): T | undefined {
  return value === FILTER_ALL ? undefined : value;
}

/** Cliente del catálogo. Los errores HTTP se propagan a la vista. */
export const CatalogService = {
  async list(filters: CatalogListFilters): Promise<CatalogProductSummaryDto[]> {
    const response = await http.get<CatalogProductSummaryDto[]>(`${BROWSE_PATH}/products`, {
      params: {
        search: filters.search.trim() || undefined,
        productType: optional(filters.productType),
        brandId: optional(filters.brandId),
        categoryId: optional(filters.categoryId),
        variants: filters.variants,
        includeRetired: filters.includeRetired,
      },
    });
    return response.data;
  },

  page: pageFetcher<CatalogPageItemDto>(http, `${PRODUCT_MASTERS_PATH}/page`),

  async getById(id: number): Promise<CatalogProductDetailDto> {
    const response = await http.get<CatalogProductDetailDto>(`${BROWSE_PATH}/products/${id}`);
    return response.data;
  },

  /** El listado de consulta no incluye la auditoría; la ficha maestra sí. */
  async getAudit(id: number): Promise<AuditFields> {
    const response = await http.get<AuditFields>(`${PRODUCT_MASTERS_PATH}/${id}`);
    return response.data;
  },

  async retire(id: number): Promise<void> {
    await http.delete(`${PRODUCT_MASTERS_PATH}/${id}`);
  },

  async retireVariant(productId: number, variantId: number): Promise<void> {
    await http.delete(`${VARIANTS_PATH}/${productId}/variants/${variantId}`);
  },

  async brandOptions(): Promise<CatalogFilterOption[]> {
    const response = await http.get<CatalogFilterOption[]>(`${BROWSE_PATH}/brands`);
    return response.data;
  },

  async unitOptions(): Promise<(CatalogFilterOption & { abbreviation: string | null })[]> {
    const response = await http.get<(CatalogFilterOption & { abbreviation: string | null })[]>(UNITS_PATH);
    return response.data;
  },

  async categoryOptions(): Promise<CatalogFilterOption[]> {
    const response = await http.get<CatalogFilterOption[]>(`${BROWSE_PATH}/categories`);
    return response.data;
  },
};
