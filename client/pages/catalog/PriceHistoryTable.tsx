import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CatalogToolsService } from "@/api/services/catalogTools";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PriceChangeSource, PriceHistoryEntryDto } from "@/types/inventory/catalogTools";
import { CATALOG_KEYS, CATALOG_PATHS } from "./catalogPaths";
import { CatalogEmpty, formatDateTime, formatMoney, useCatalogAccess } from "./catalogUi";

const ACTORS_STALE_MS = 300_000;

const SOURCE_LABELS: Record<PriceChangeSource, string> = {
  INITIAL: "Alta",
  MANUAL: "Edición",
  CSV_IMPORT: "Importación CSV",
};

export function PriceHistoryTable({ rows, showProduct = false }: { rows: PriceHistoryEntryDto[]; showProduct?: boolean }) {
  const { canEdit } = useCatalogAccess();
  const actors = useQuery({
    queryKey: CATALOG_KEYS.actors,
    queryFn: CatalogToolsService.actorNames,
    enabled: canEdit && rows.length > 0,
    staleTime: ACTORS_STALE_MS,
    retry: false,
  });

  if (rows.length === 0) {
    return <CatalogEmpty>Todavía no hay cambios de precio registrados.</CatalogEmpty>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/60 hover:bg-muted/60">
          <TableHead>Fecha</TableHead>
          {showProduct ? <TableHead>Producto</TableHead> : null}
          <TableHead className="text-right">Precio anterior</TableHead>
          <TableHead className="text-right">Precio nuevo</TableHead>
          <TableHead>Usuario</TableHead>
          <TableHead>Origen</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id} className="transition-colors duration-150">
            <TableCell className="whitespace-nowrap tabular-nums">{formatDateTime(row.changedAt)}</TableCell>
            {showProduct ? (
              <TableCell>
                <Link to={CATALOG_PATHS.detail(row.productId)} className="font-medium hover:underline">
                  {row.productName ?? row.productId}
                </Link>
                <p className="text-xs text-muted-foreground">{row.sku}</p>
              </TableCell>
            ) : null}
            <TableCell className="text-right tabular-nums text-muted-foreground">{formatMoney(row.previousPrice)}</TableCell>
            <TableCell className="text-right font-bold tabular-nums">{formatMoney(row.newPrice)}</TableCell>
            <TableCell className="font-medium" title={row.changedBy}>
              {actors.data?.[row.changedBy] ?? row.changedByName}
            </TableCell>
            <TableCell>
              <Badge variant="neutral">{SOURCE_LABELS[row.source]}</Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
