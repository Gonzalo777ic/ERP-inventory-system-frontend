import { useState } from "react";
import { SalesCommercialService, salesCommercialQueryKeys } from "@/api/services/salesCommercialService";
import { partnerLabel } from "@/api/services/partnerService";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Textarea } from "@/components/ui/textarea";
import { saleOrderReference, type SaleOrderView } from "@/types/salesCommercial";
import type { WarrantyClaim, WarrantyClaimAction } from "@/types/salesWorkflow";
import {
  SALES_FIELD_LIMITS,
  SalesField,
  SalesFormDialog,
  SalesLookup,
  SalesQueryState,
  positiveInt,
  useSalesMutation,
  useSalesQuery,
} from "./SalesUi";

export function SalesOpenClaimDialog({ order, onClose }: { order?: SaleOrderView; onClose: () => void }) {
  const [orderId, setOrderId] = useState<number | null>(order?.id ?? null);
  const [lineId, setLineId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [issue, setIssue] = useState("");
  const orders = useSalesQuery(salesCommercialQueryKeys.orders(), SalesCommercialService.listOrders, !order);
  const warranties = useSalesQuery(salesWorkflowKeys.warranties, SalesWorkflowService.warranties);
  const selected = order ?? orders.data?.find((item) => item.id === orderId) ?? null;
  const line = selected?.lines.find((item) => item.id === lineId) ?? null;
  const qty = positiveInt(quantity);

  const mutation = useSalesMutation(
    SalesWorkflowService.openClaim,
    "Reclamo de garantía registrado",
    onClose,
  );

  return (
    <SalesFormDialog
      title="Nuevo reclamo de garantía"
      description="El reclamo queda vinculado a la línea del pedido original."
      submitLabel="Registrar reclamo"
      errorFallback="No se pudo registrar el reclamo."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={selected !== null && line !== null && qty !== null && qty <= line.quantity && issue.trim() !== ""}
      onClose={onClose}
      onSubmit={() => {
        if (!selected || !line || qty === null) return;
        mutation.mutate({ saleOrderId: selected.id, lineId: line.id, quantity: qty, issue: issue.trim() });
      }}
    >
      {!order ? (
        <SalesField id="claim-order" label="Pedido original">
          <SalesLookup
            id="claim-order"
            query={orders}
            toOption={(item) => ({
              value: item.id,
              label: `${saleOrderReference(item)} · ${partnerLabel(item)}`,
            })}
            value={orderId}
            onChange={(next) => {
              setOrderId(next);
              setLineId(null);
            }}
            placeholder="Selecciona un pedido"
            fallback="Error al cargar pedidos."
            disabled={mutation.isPending}
          />
        </SalesField>
      ) : null}
      {selected ? (
        <SalesQueryState query={warranties} loading="Cargando garantías…" fallback="Error al cargar garantías.">
          {(items) => {
            const covered = new Set(items.map((item) => item.productId));
            const lines = selected.lines.filter((item) => covered.has(item.productId));
            if (lines.length === 0) {
              return (
                <p className="text-sm text-muted-foreground">
                  Ningún producto de este pedido tiene garantía configurada.
                </p>
              );
            }
            return (
              <SalesField id="claim-line" label="Producto">
                <SearchableDropdown<number>
                  id="claim-line"
                  options={lines.map((item) => ({ value: item.id, label: item.productName }))}
                  value={lineId}
                  placeholder="Selecciona un producto"
                  disabled={mutation.isPending}
                  onValueChange={(next) => setLineId(next === "" ? null : next)}
                />
              </SalesField>
            );
          }}
        </SalesQueryState>
      ) : null}
      <SalesField id="claim-quantity" label="Cantidad" hint={line ? `Vendidas: ${line.quantity}` : undefined}>
        <Input
          id="claim-quantity"
          type="number"
          min="1"
          max={line?.quantity}
          step="1"
          value={quantity}
          disabled={mutation.isPending}
          onChange={(event) => setQuantity(event.target.value)}
        />
      </SalesField>
      <SalesField id="claim-issue" label="Problema reportado">
        <Textarea
          id="claim-issue"
          maxLength={SALES_FIELD_LIMITS.notes}
          value={issue}
          disabled={mutation.isPending}
          onChange={(event) => setIssue(event.target.value)}
        />
      </SalesField>
    </SalesFormDialog>
  );
}

export const CLAIM_ACTION_LABELS: Record<WarrantyClaimAction, string> = {
  approve: "Aprobar",
  reject: "Rechazar",
  resolve: "Resolver",
};

export function SalesClaimActionDialog({
  claim,
  action,
  onClose,
}: {
  claim: WarrantyClaim;
  action: WarrantyClaimAction;
  onClose: () => void;
}) {
  const [notes, setNotes] = useState("");
  const mutation = useSalesMutation(
    () => SalesWorkflowService.actOnClaim(claim.id, action, notes.trim()),
    "Reclamo actualizado",
    onClose,
  );
  const label = CLAIM_ACTION_LABELS[action];
  return (
    <SalesFormDialog
      title={`${label} reclamo #${claim.id}`}
      description={`${claim.productName}: ${claim.issue}`}
      submitLabel={label}
      errorFallback="No se pudo actualizar el reclamo."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={notes.trim() !== ""}
      destructive={action === "reject"}
      onSubmit={() => mutation.mutate(undefined)}
      onClose={onClose}
    >
      <SalesField id="claim-notes" label={action === "resolve" ? "Resolución" : "Observación"}>
        <Textarea
          id="claim-notes"
          maxLength={SALES_FIELD_LIMITS.notes}
          value={notes}
          disabled={mutation.isPending}
          onChange={(event) => setNotes(event.target.value)}
        />
      </SalesField>
    </SalesFormDialog>
  );
}
