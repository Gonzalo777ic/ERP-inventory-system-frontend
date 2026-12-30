import { useState } from "react";
import { Truck } from "lucide-react";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SaleOrderView } from "@/types/salesCommercial";
import { formatDate } from "@/utils/format";
import {
  SALES_FIELD_LIMITS,
  SalesField,
  SalesFormDialog,
  SalesPanel,
  SalesQueryState,
  optionalText,
  positiveInt,
  useSalesMutation,
  useSalesQuery,
} from "./SalesUi";

export function SalesDeliveryPanel({ order }: { order: SaleOrderView }) {
  const query = useSalesQuery(salesWorkflowKeys.deliveries(order.id), () => SalesWorkflowService.deliveries(order.id));
  const [open, setOpen] = useState(false);
  const hasPending = order.lines.some((line) => line.pendingQuantity > 0);

  return (
    <SalesPanel
      title="Entregas"
      actions={
        <Button variant="outline" className="gap-2" disabled={!hasPending} onClick={() => setOpen(true)}>
          <Truck className="h-5 w-5" />
          {hasPending ? "Registrar entrega" : "Todo entregado"}
        </Button>
      }
    >
      <SalesQueryState
        query={query}
        loading="Cargando entregas…"
        fallback="Error al cargar entregas."
        isEmpty={(items) => items.length === 0}
        empty="Aún no hay entregas registradas."
      >
        {(deliveries) => (
          <ul className="divide-y divide-border">
            {deliveries.map((delivery) => (
              <li key={delivery.id} className="space-y-1 p-4 text-sm">
                <p className="font-medium">
                  Entrega #{delivery.id} · {formatDate(delivery.deliveredAt)}
                </p>
                <p className="text-muted-foreground">{delivery.deliveredBy}</p>
                <ul>
                  {delivery.lines.map((line, index) => (
                    <li key={`${line.lineId}-${index}`}>
                      {line.productName}: <span className="tabular-nums">{line.quantity}</span>
                    </li>
                  ))}
                </ul>
                {delivery.notes ? <p className="text-muted-foreground">{delivery.notes}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </SalesQueryState>
      {open ? <DeliveryDialog order={order} onClose={() => setOpen(false)} /> : null}
    </SalesPanel>
  );
}

function DeliveryDialog({ order, onClose }: { order: SaleOrderView; onClose: () => void }) {
  const pendingLines = order.lines.filter((line) => line.pendingQuantity > 0);
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState("");
  const filled = pendingLines.filter((line) => (quantities[line.id] ?? "").trim() !== "");
  const valid =
    filled.length > 0 &&
    filled.every((line) => {
      const quantity = positiveInt(quantities[line.id]);
      return quantity !== null && quantity <= line.pendingQuantity;
    });
  const mutation = useSalesMutation(
    () =>
      SalesWorkflowService.deliver(order.id, {
        notes: optionalText(notes),
        lines: filled.map((line) => ({ lineId: line.id, quantity: Number(quantities[line.id]) })),
      }),
    "Entrega registrada",
    onClose,
  );

  return (
    <SalesFormDialog
      title="Registrar entrega"
      description="Indica cuántas unidades se entregan ahora. Deja en blanco las líneas que no se entregan."
      submitLabel="Registrar entrega"
      errorFallback="No se pudo registrar la entrega."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={valid}
      onSubmit={() => mutation.mutate(undefined)}
      onClose={onClose}
    >
      <Button
        type="button"
        variant="outline"
        disabled={mutation.isPending}
        onClick={() =>
          setQuantities(Object.fromEntries(pendingLines.map((line) => [line.id, String(line.pendingQuantity)])))
        }
      >
        Completar todo lo pendiente
      </Button>
      {pendingLines.map((line) => (
        <SalesField
          key={line.id}
          id={`delivery-${line.id}`}
          label={line.productName}
          hint={`Pendiente: ${line.pendingQuantity}`}
        >
          <Input
            id={`delivery-${line.id}`}
            type="number"
            min="1"
            max={line.pendingQuantity}
            step="1"
            value={quantities[line.id] ?? ""}
            disabled={mutation.isPending}
            onChange={(event) => setQuantities((current) => ({ ...current, [line.id]: event.target.value }))}
          />
        </SalesField>
      ))}
      <SalesField id="delivery-notes" label="Notas">
        <Textarea
          id="delivery-notes"
          maxLength={SALES_FIELD_LIMITS.short}
          value={notes}
          disabled={mutation.isPending}
          onChange={(event) => setNotes(event.target.value)}
        />
      </SalesField>
    </SalesFormDialog>
  );
}
