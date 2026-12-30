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

export function SalesOrdersPanel() {
  const { data: orders = [], isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: salesCommercialQueryKeys.orders(),
    queryFn: () => SalesCommercialService.listOrders(),
    staleTime: SALES_COMMERCIAL_STALE_MS,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-3">Cargando pedidos…</span>
      </div>
    );
  }

  if (isError) {
    return (
      <CommercialErrorState
        error={error}
        fallback="Error al cargar pedidos."
        retrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }

  if (orders.length === 0) {
    return (
      <p className="text-center py-10 text-muted-foreground">
        Aún no hay pedidos de venta.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/60 hover:bg-muted/60">
          <TableHead>Número</TableHead>
          <TableHead>Cliente</TableHead>
          <TableHead>Fecha</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Origen</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead className="w-[72px] text-center">Acciones</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id} className="transition-colors duration-150">
            <TableCell className="font-medium">{saleOrderReference(order)}</TableCell>
            <TableCell>{partnerLabel(order)}</TableCell>
            <TableCell>{formatDate(order.confirmedAt ?? order.createdAt)}</TableCell>
            <TableCell>
              <Badge variant={SALE_ORDER_STATUS_BADGE[order.status]}>
                {SALE_ORDER_STATUS_LABELS[order.status]}
              </Badge>
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {order.opportunityId ? `Oportunidad #${order.opportunityId}` : "—"}
            </TableCell>
            <TableCell className="font-bold text-right tabular-nums">
              {formatCurrency(order.totalAmount, order.currency)}
            </TableCell>
            <TableCell className="text-center">
              <Button asChild variant="ghost" size="icon" title="Ver detalle">
                <Link to={`/sales/orders/${order.id}`} aria-label="Ver detalle">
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
