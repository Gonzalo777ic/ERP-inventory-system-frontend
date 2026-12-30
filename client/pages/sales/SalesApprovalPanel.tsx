import { useState } from "react";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  SALE_APPROVAL_LABELS,
  formatPercent,
  type SaleApprovalKind,
} from "@/types/salesWorkflow";
import { formatCurrency, formatDate } from "@/utils/format";
import {
  SALES_FIELD_LIMITS,
  SalesField,
  SalesFormDialog,
  SalesPanel,
  SalesQueryState,
  useSalesMutation,
  useSalesQuery,
} from "./SalesUi";

function CheckBadge({ exceeded, approved }: { exceeded: boolean; approved: boolean }) {
  if (approved) return <Badge variant="success">Autorizado</Badge>;
  if (exceeded) return <Badge variant="warning">Requiere autorización</Badge>;
  return <Badge variant="neutral">Dentro del límite</Badge>;
}

export function SalesApprovalPanel({ orderId, draft }: { orderId: number; draft: boolean }) {
  const query = useSalesQuery(salesWorkflowKeys.approvals(orderId), () => SalesWorkflowService.approvals(orderId));
  const [kind, setKind] = useState<SaleApprovalKind | null>(null);

  return (
    <SalesPanel title="Crédito y autorizaciones">
      <SalesQueryState query={query} loading="Revisando autorizaciones…" fallback="Error al revisar autorizaciones.">
        {({ credit, discount, canApprove, approvals }) => (
          <div className="space-y-4 p-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-lg border border-border p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">Límite de crédito</h3>
                  {credit.creditLimit !== null ? <CheckBadge {...credit} /> : null}
                </div>
                {credit.creditLimit === null ? (
                  <p className="text-sm text-muted-foreground">El cliente no tiene límite de crédito configurado.</p>
                ) : (
                  <dl className="grid grid-cols-2 gap-1 text-sm">
                    <dt className="text-muted-foreground">Límite</dt>
                    <dd className="text-right tabular-nums">{formatCurrency(credit.creditLimit, credit.currency)}</dd>
                    <dt className="text-muted-foreground">Por cobrar</dt>
                    <dd className="text-right tabular-nums">
                      {credit.outstanding === null ? "—" : formatCurrency(credit.outstanding, credit.currency)}
                    </dd>
                    <dt className="text-muted-foreground">Exposición con este pedido</dt>
                    <dd className="text-right font-bold tabular-nums">
                      {credit.exposure === null ? "—" : formatCurrency(credit.exposure, credit.currency)}
                    </dd>
                  </dl>
                )}
                {draft && canApprove && credit.exceeded && !credit.approved ? (
                  <Button variant="outline" onClick={() => setKind("CREDIT_LIMIT")}>
                    Autorizar crédito
                  </Button>
                ) : null}
              </div>

              <div className="space-y-2 rounded-lg border border-border p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">Descuento manual</h3>
                  <CheckBadge {...discount} />
                </div>
                <dl className="grid grid-cols-2 gap-1 text-sm">
                  <dt className="text-muted-foreground">Mayor descuento por línea</dt>
                  <dd className="text-right font-bold tabular-nums">{formatPercent(discount.discountPercent)}</dd>
                  <dt className="text-muted-foreground">Máximo de tu rol</dt>
                  <dd className="text-right tabular-nums">{formatPercent(discount.maxPercent)}</dd>
                </dl>
                {draft && canApprove && discount.discountPercent > 0 && !discount.approved ? (
                  <Button variant="outline" onClick={() => setKind("DISCOUNT")}>
                    Aprobar descuento
                  </Button>
                ) : null}
              </div>
            </div>

            {approvals.length > 0 ? (
              <ul className="divide-y divide-border text-sm">
                {approvals.map((approval) => (
                  <li key={approval.id} className="py-2">
                    <p className="font-medium">
                      {SALE_APPROVAL_LABELS[approval.kind]} hasta{" "}
                      {approval.kind === "DISCOUNT"
                        ? formatPercent(approval.approvedValue)
                        : formatCurrency(approval.approvedValue, credit.currency)}
                    </p>
                    <p className="text-muted-foreground">
                      {approval.approvedBy} · {formatDate(approval.approvedAt)} · {approval.reason}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </SalesQueryState>
      {kind ? <ApprovalDialog orderId={orderId} kind={kind} onClose={() => setKind(null)} /> : null}
    </SalesPanel>
  );
}

function ApprovalDialog({ orderId, kind, onClose }: { orderId: number; kind: SaleApprovalKind; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const mutation = useSalesMutation(
    () => SalesWorkflowService.approve(orderId, kind, reason.trim()),
    "Autorización registrada",
    onClose,
  );
  return (
    <SalesFormDialog
      title={`Autorizar: ${SALE_APPROVAL_LABELS[kind]}`}
      description="La autorización cubre hasta el valor actual. Si aumenta, habrá que autorizar de nuevo."
      submitLabel="Autorizar"
      errorFallback="No se pudo registrar la autorización."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={reason.trim() !== ""}
      onSubmit={() => mutation.mutate(undefined)}
      onClose={onClose}
    >
      <SalesField id="sales-approval-reason" label="Motivo">
        <Textarea
          id="sales-approval-reason"
          maxLength={SALES_FIELD_LIMITS.short}
          value={reason}
          disabled={mutation.isPending}
          onChange={(event) => setReason(event.target.value)}
        />
      </SalesField>
    </SalesFormDialog>
  );
}
