export const CATALOG_PATHS = {
  list: "/catalog",
  detail: (id: number | string) => `/catalog/${id}`,
  priceHistory: "/catalog/price-history",
  csv: "/catalog/csv",
  abc: "/catalog/abc",
  labels: "/catalog/labels",
} as const;

export const LABEL_PRODUCT_PARAM = "product";

export function labelsPath(productId: number): string {
  return `${CATALOG_PATHS.labels}?${LABEL_PRODUCT_PARAM}=${productId}`;
}

const ADMIN = "ROLE_ADMIN";

/** Mismos roles que CatalogAccess en el backend. */
export const CATALOG_ROLES = {
  readers: [ADMIN, "ROLE_VENDOR", "ROLE_SUPPLIER", "ROLE_AUDITOR", "ROLE_INVENTORY_MANAGER", "ROLE_COMPRAS"],
  internal: [ADMIN, "ROLE_VENDOR", "ROLE_AUDITOR", "ROLE_INVENTORY_MANAGER", "ROLE_COMPRAS"],
  analysts: [ADMIN, "ROLE_AUDITOR", "ROLE_INVENTORY_MANAGER"],
  admin: [ADMIN],
};

export const CATALOG_KEYS = {
  all: ["catalog"] as const,
  priceHistory: (productId?: number) => ["catalog", "price-history", productId ?? "all"] as const,
  actors: ["catalog-actors"] as const,
  csvFormat: ["catalog", "csv-format"] as const,
  abc: (days: number | null) => ["catalog", "abc", days ?? "default"] as const,
  labels: ["catalog", "labels"] as const,
};

export const CATALOG_STALE_MS = 30_000;
