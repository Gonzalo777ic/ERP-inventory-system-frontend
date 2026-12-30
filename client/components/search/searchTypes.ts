import {
  ClipboardList,
  FileText,
  HandCoins,
  Package,
  Receipt,
  Search,
  ShoppingCart,
  Truck,
  User,
  type LucideIcon,
} from "lucide-react";
import type { SearchResult } from "@/api/services/globalSearchService";
import type { ServiceSource } from "@/api/serviceClient";

const SEARCH_TYPES: Record<string, { label: string; icon: LucideIcon }> = {
  PRODUCT: { label: "Productos", icon: Package },
  SUPPLIER: { label: "Proveedores", icon: Truck },
  PURCHASE_ORDER: { label: "Órdenes de compra", icon: ClipboardList },
  VENDOR_BILL: { label: "Facturas de proveedor", icon: Receipt },
  CUSTOMER: { label: "Clientes", icon: User },
  SALE: { label: "Ventas", icon: ShoppingCart },
  SALE_ORDER: { label: "Pedidos de venta", icon: ClipboardList },
  INVOICE: { label: "Facturas", icon: FileText },
  RECEIVABLE: { label: "Cuentas por cobrar", icon: HandCoins },
};

export type SearchGroup = {
  type: string;
  label: string;
  icon: LucideIcon;
  results: Array<SearchResult & { source: ServiceSource }>;
};

export function groupSearchResults(batches: Array<{ source: ServiceSource; results: SearchResult[] }>): SearchGroup[] {
  const groups = new Map<string, SearchGroup>();
  for (const { source, results } of batches) {
    for (const result of results) {
      let group = groups.get(result.type);
      if (!group) {
        const view = SEARCH_TYPES[result.type] ?? { label: result.type, icon: Search };
        group = { type: result.type, ...view, results: [] };
        groups.set(result.type, group);
      }
      group.results.push({ ...result, source });
    }
  }
  return [...groups.values()];
}

export function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
