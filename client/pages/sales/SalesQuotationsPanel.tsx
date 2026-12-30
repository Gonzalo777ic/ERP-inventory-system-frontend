import { Link } from "react-router-dom";
import { Eye, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { partnerLabel } from "../../api/services/partnerService";
import {
  SALES_COMMERCIAL_STALE_MS,
  SalesCommercialService,
  salesCommercialQueryKeys,
} from "../../api/services/salesCommercialService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  SALE_ORDER_STATUS_BADGE,
  SALE_ORDER_STATUS_LABELS,
  saleOrderReference,
} from "../../types/salesCommercial";
import { formatCurrency, formatDate } from "../../utils/format";

export function SalesQuotationsPanel() {
  const { data: quotations = [], isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: salesCommercialQueryKeys.quotations(),
    queryFn: () => SalesCommercialService.listQuotations(),
    staleTime: SALES_COMMERCIAL_STALE_MS,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-3">Cargando cotizaciones…</span>
      </div>
    );
  }

  if (isError) {
    return (
      <CommercialErrorState
        error={error}
        fallback="Error al cargar cotizaciones."
        retrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }

  if (quotations.length === 0) {
    return (
      <p className="text-center py-10 text-muted-foreground">
        Aún no hay cotizaciones de venta.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/60 hover:bg-muted/60">
          <TableHead>Número</TableHead>
          <TableHead>Cliente</TableHead>
          <TableHead>Emisión</TableHead>
          <TableHead>Vigencia</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead className="w-[72px] text-center">Acciones</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {quotations.map((q) => (
          <TableRow key={q.id} className="transition-colors duration-150">
            <TableCell className="font-medium">{saleOrderReference(q)}</TableCell>
            <TableCell>{partnerLabel(q)}</TableCell>
            <TableCell>{formatDate(q.createdAt)}</TableCell>
            <TableCell>{formatDate(q.validUntil)}</TableCell>
            <TableCell>
              <Badge variant={SALE_ORDER_STATUS_BADGE[q.status]}>
                {SALE_ORDER_STATUS_LABELS[q.status]}
              </Badge>
            </TableCell>
            <TableCell className="font-bold text-right tabular-nums">
              {formatCurrency(q.totalAmount, q.currency)}
            </TableCell>
            <TableCell className="text-center">
              <Button asChild variant="ghost" size="icon" title="Ver detalle">
                <Link to={`/sales/quotations/${q.id}`} aria-label="Ver detalle">
                  <Eye className="h-4 w-4" />
                </Link>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
