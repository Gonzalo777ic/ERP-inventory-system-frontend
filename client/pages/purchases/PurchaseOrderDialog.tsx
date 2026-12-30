import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { getPurchaseOrderById } from "@/api/services/purchase-order";
import { CollaborationPanel } from "@/components/collaboration/CollaborationPanel";
import PurchaseOrderForm from "@/components/forms/PurchaseOrderForm";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { OrderStatus, PurchaseOrder } from "@/types/index";

const EDITABLE_STATUSES: OrderStatus[] = ["BORRADOR", "PENDIENTE"];

function canEditPurchaseOrder(order: PurchaseOrder, isSupplier: boolean): boolean {
  return !isSupplier && EDITABLE_STATUSES.includes(order.status);
}

type Props = {
  open: boolean;
  orderId: number | null;
  isSupplier: boolean;
  queryKey: readonly unknown[];
  onClose: () => void;
};

export function PurchaseOrderDialog({ open, orderId, isSupplier, queryKey, onClose }: Props) {
  const query = useQuery({
    queryKey: [...queryKey, orderId],
    queryFn: () => getPurchaseOrderById(orderId!),
    enabled: open && orderId != null,
    staleTime: 0,
  });
  const order = orderId != null ? query.data : undefined;
  const readOnly = orderId != null && !(order && canEditPurchaseOrder(order, isSupplier));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle>
            {orderId != null ? `${readOnly ? "Detalle" : "Editar"} OC-${orderId}` : "Nueva orden de compra"}
          </DialogTitle>
          <DialogDescription className="sr-only">Datos de la orden de compra.</DialogDescription>
        </DialogHeader>
        {orderId == null ? (
          <PurchaseOrderForm key="new" onSuccess={onClose} />
        ) : query.isLoading ? (
          <div className="flex items-center justify-center py-16" role="status">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
            <span className="ml-3 text-muted-foreground">Cargando detalle…</span>
          </div>
        ) : !order ? (
          <QueryErrorState
            title={`No se pudo abrir la orden OC-${orderId}.`}
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <div className="min-w-0 space-y-6">
            <PurchaseOrderForm key={order.id} defaultPurchaseOrder={order} onSuccess={onClose} readOnly={readOnly} />
            <CollaborationPanel source="inventory" entityType="PURCHASE_ORDER" entityId={order.id} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
