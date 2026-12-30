import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { CatalogToolsService } from "@/api/services/catalogTools";
import { CATALOG_KEYS, CATALOG_STALE_MS } from "./catalogPaths";
import { CatalogEmpty, CatalogHeader, CatalogPanel, CatalogQuery, CatalogSearch } from "./catalogUi";
import { PriceHistoryTable } from "./PriceHistoryTable";

export default function PriceHistoryPage() {
  const [search, setSearch] = useState("");
  const query = useQuery({
    queryKey: CATALOG_KEYS.priceHistory(),
    queryFn: CatalogToolsService.recentPriceChanges,
    staleTime: CATALOG_STALE_MS,
  });
  const rows = query.data ?? [];
  const term = search.trim().toLowerCase();
  const visible = term
    ? rows.filter((row) => [row.sku, row.productName].some((value) => value?.toLowerCase().includes(term)))
    : rows;

  return (
    <div className="p-6 space-y-6">
      <CatalogHeader icon={History} title="Historial de precios" description="Cambios recientes del precio de lista, con su autor y fecha.">
        <CatalogSearch value={search} onChange={setSearch} label="Buscar por nombre o SKU" />
      </CatalogHeader>
      <CatalogPanel>
        <CatalogQuery query={query} loading="Cargando historial…" errorTitle="No se pudo cargar el historial de precios">
          {rows.length > 0 && visible.length === 0 ? (
            <CatalogEmpty>No hay cambios que coincidan con la búsqueda.</CatalogEmpty>
          ) : (
            <PriceHistoryTable rows={visible} showProduct />
          )}
        </CatalogQuery>
      </CatalogPanel>
    </div>
  );
}
