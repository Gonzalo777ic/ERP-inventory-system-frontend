import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Ban, Check, Loader2, PackageCheck, Pencil, Play } from "lucide-react";
import { labelOrder, ManufacturingOrderService } from "@/api/services/manufacturingOrderService";
import { ManufacturingOrderForm } from "@/components/forms/ManufacturingOrderForm";
import {
  InventoryLabelsNotice,
  useInventoryLabels,
} from "@/components/inventory/InventoryLabelsNotice";
import { MoComponentsPanel } from "@/components/mrp/MoComponentsPanel";
import { MoConfirmDialog } from "@/components/mrp/MoConfirmDialog";
import { MoCostPanel } from "@/components/mrp/MoCostPanel";
import { MoMaterialDialog, type MoMaterialTarget } from "@/components/mrp/MoMaterialDialog";
import { MrpSubNav } from "@/components/mrp/MrpSubNav";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  MANUFACTURING_PATHS,
  moDetailKey,
  useManufacturingCatalogs,
  useManufacturingMutation,
} from "@/hooks/useManufacturingOrders";
import type { MoTransition, ReviseMoRequest } from "@/types/inventory/mrp";
import { formatMrpInstant, MO_STATUS_BADGE, MO_STATUS_LABELS } from "./mrpLabels";

const TRANSITION_DONE: Record<MoTransition, string> = {
  confirm: "Orden confirmada.",
  start: "Fabricación iniciada.",
  consume: "Consumo teórico registrado en los componentes pendientes.",
  produce: "Orden terminada.",
  cancel: "Orden anulada. El documento permanece en el libro.",
};

type ConfirmedAction = "consume" | "produce" | "cancel";

const CONFIRMATIONS: Record<ConfirmedAction, { title: string; description: string; label: string }> = {
  consume: {
    title: "Consumir lo teórico",
    description: "Se registrará la cantidad teórica en cada componente sin consumo registrado.",
    label: "Registrar consumo",
  },
  produce: {
    title: "Terminar orden",
    description: "Se registrará la producción completa y la orden quedará cerrada.",
    label: "Terminar",
  },
  cancel: {
    title: "Anular orden",
    description: "La orden quedará en el libro como anulada.",
    label: "Anular",
  },
};

export default function ManufacturingOrderDetailPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const validId = Number.isInteger(orderId) && orderId > 0;

  const catalog = useInventoryLabels();
  const commercial = useManufacturingCatalogs();
  const [target, setTarget] = useState<MoMaterialTarget | null>(null);
  const [pendingAction, setPendingAction] = useState<ConfirmedAction | null>(null);
  const [editing, setEditing] = useState(false);

  const orderQuery = useQuery({
    queryKey: moDetailKey(orderId),
    queryFn: () => ManufacturingOrderService.get(orderId),
    enabled: validId,
  });

  const transition = useManufacturingMutation(
    (action: MoTransition) => ManufacturingOrderService.transition(orderId, action),
    {
      success: (_order, action) => TRANSITION_DONE[action],
      error: "No se pudo actualizar la orden.",
    },
    () => setPendingAction(null),
  );

  const revise = useManufacturingMutation(
    (request: ReviseMoRequest) => ManufacturingOrderService.revise(orderId, request),
    { success: (order) => `${order.name} guardada.`, error: "No se pudo guardar la orden." },
    () => setEditing(false),
  );

  const back = (
    <Button variant="outline" asChild className="gap-2">
      <Link to={MANUFACTURING_PATHS.list}>
        <ArrowLeft className="h-5 w-5" />
        Volver al listado
      </Link>
    </Button>
  );

  if (!validId || orderQuery.isError) {
    return (
      <div className="space-y-6 p-6">
        {back}
        <QueryErrorState
          title="No se pudo cargar la orden"
          error={orderQuery.error ?? new Error("Identificador de orden no válido.")}
          retrying={orderQuery.isFetching}
          onRetry={() => void orderQuery.refetch()}
        />
      </div>
    );
  }

  if (!orderQuery.data) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-3">Cargando orden…</span>
      </div>
    );
  }

  const order = labelOrder(orderQuery.data, catalog.labels);
  const busy = transition.isPending;
  const confirmation = pendingAction ? CONFIRMATIONS[pendingAction] : null;

  const facts: Array<[string, string]> = [
    ["Receta", order.bomCode],
    ["Empresa", commercial.entityName(order.legalEntityId)],
    ["Almacén", order.warehouseCode],
    ["Cliente", commercial.clientName(order.clientId)],
    ["Ciclo de costeo", order.cycleLabel ?? "—"],
    ["Pedido de venta", order.salesOrderRef ?? "—"],
    ["Producido", `${order.qtyProduced}/${order.qtyToProduce} ${order.uom}`],
    ["Creada", formatMrpInstant(order.createdAt)],
    ["Confirmada", formatMrpInstant(order.confirmedAt)],
    ["Iniciada", formatMrpInstant(order.startedAt)],
    order.status === "CANCELLED"
      ? ["Anulada", formatMrpInstant(order.cancelledAt)]
      : ["Terminada", formatMrpInstant(order.finishedAt)],
  ];

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold">{order.name}</h1>
            <Badge variant={MO_STATUS_BADGE[order.status]}>{MO_STATUS_LABELS[order.status]}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {order.productSku} — {order.productName}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {back}
          {order.cancellable ? (
            <Button
              variant="outline"
              className="gap-2 text-destructive"
              disabled={busy}
              onClick={() => setPendingAction("cancel")}
            >
              <Ban className="h-5 w-5" />
              Anular
            </Button>
          ) : null}
          {order.status === "DRAFT" ? (
            <>
              <Button variant="outline" className="gap-2" disabled={busy} onClick={() => setEditing(true)}>
                <Pencil className="h-5 w-5" />
                Editar
              </Button>
              <Button className="gap-2 shadow-md" disabled={busy} onClick={() => transition.mutate("confirm")}>
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                Confirmar
              </Button>
            </>
          ) : null}
          {order.status === "CONFIRMED" ? (
            <Button className="gap-2 shadow-md" disabled={busy} onClick={() => transition.mutate("start")}>
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
              Iniciar fabricación
            </Button>
          ) : null}
          {order.status === "IN_PROGRESS" ? (
            <>
              {!order.componentsConsumed ? (
                <Button variant="outline" disabled={busy} onClick={() => setPendingAction("consume")}>
                  Consumir lo teórico
                </Button>
              ) : null}
              <Button
                className="gap-2 shadow-md"
                disabled={busy || !order.componentsConsumed}
                title={order.componentsConsumed ? undefined : "Falta registrar consumo de componentes"}
                onClick={() => setPendingAction("produce")}
              >
                <PackageCheck className="h-5 w-5" />
                Terminar orden
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <MrpSubNav />
      <InventoryLabelsNotice source={catalog} />
      {commercial.error ? (
        <QueryErrorState
          title="No se pudieron cargar empresas o clientes"
          error={commercial.error}
          retrying={commercial.retrying}
          onRetry={commercial.retry}
        />
      ) : null}

      <section className="rounded-lg border border-border bg-card p-4 shadow-xl">
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {order.notes ? (
          <p className="mt-4 border-t border-border pt-3 text-sm">{order.notes}</p>
        ) : null}
      </section>

      <MoComponentsPanel order={order} onRecord={setTarget} />
      <MoCostPanel order={order} />

      <MoMaterialDialog orderId={order.id} target={target} onClose={() => setTarget(null)} />

      <MoConfirmDialog
        open={confirmation != null}
        title={confirmation?.title ?? ""}
        description={confirmation?.description ?? ""}
        confirmLabel={confirmation?.label ?? ""}
        destructive={pendingAction === "cancel"}
        pending={busy}
        onConfirm={() => pendingAction && transition.mutate(pendingAction)}
        onClose={() => setPendingAction(null)}
      />

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>Editar {order.name}</DialogTitle>
          </DialogHeader>
          <ManufacturingOrderForm
            order={order}
            pending={revise.isPending}
            submitError={revise.error}
            submitLabel="Guardar cambios"
            onSubmit={({ quantityToProduce, notes, cycle, clientId, salesOrderRef }) =>
              revise.mutate({ quantityToProduce, notes, cycle, clientId, salesOrderRef })
            }
            onCancel={() => setEditing(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
