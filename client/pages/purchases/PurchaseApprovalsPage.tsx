import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Ban, CheckSquare, Eye, ThumbsUp } from "lucide-react";
import { APPROVALS_KEY, ProcurementInsightsService } from "@/api/services/procurementInsightsService";
import { approvePurchaseOrder, getPurchaseOrderById, rejectApprovalPurchaseOrder } from "@/api/services/purchase-order";
import { ApprovalLevelsPanel } from "@/components/compras/ApprovalLevelsPanel";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import {
  ConfirmActionDialog,
  DataPanel,
  EmptyState,
  ErrorState,
  LoadingState,
  QueryPanel,
  RowAction,
  ScreenDialog,
  ScreenHeader,
  SearchBox,
  matchesSearch,
} from "@/components/compras/DocumentScreen";
import PurchaseOrderForm from "@/components/forms/PurchaseOrderForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useConfirmedAction } from "@/hooks/useConfirmedAction";
import { formatIsoDate, formatMoney } from "@/types/inventory/procurementDocuments";
import { APPROVAL_OUTCOME, formatDateTime, type PendingApproval } from "@/types/inventory/procurementInsights";
import { supplierProfilePath } from "./procurementPaths";

type Decision = "approve" | "reject";
type Target = PendingApproval & { id: number };

export default function PurchaseApprovalsPage() {
  const [search, setSearch] = useState("");
  const [detailId, setDetailId] = useState<number | null>(null);
  const inboxQuery = useQuery({ queryKey: APPROVALS_KEY, queryFn: ProcurementInsightsService.approvals });
  const detailQuery = useQuery({
    queryKey: ["purchase-orders", detailId],
    queryFn: () => getPurchaseOrderById(detailId!),
    enabled: detailId != null,
  });
  const decisions = useConfirmedAction<Decision, Target>({
    run: (action, id) => (action === "approve" ? approvePurchaseOrder(id) : rejectApprovalPurchaseOrder(id)),
    spec: (action, target) =>
      action === "approve"
        ? {
            title: `Aprobar OC-${target.id}`,
            description: `La orden de ${target.supplierName} por ${formatMoney(target.total)} quedará lista para el proveedor.`,
            confirmLabel: "Aprobar",
            success: `OC-${target.id} aprobada.`,
            failure: "No se pudo aprobar la orden.",
          }
        : {
            title: `Rechazar OC-${target.id}`,
            description: "La orden quedará rechazada y seguirá en el historial.",
            confirmLabel: "Rechazar",
            destructive: true,
            success: `OC-${target.id} rechazada.`,
            failure: "No se pudo rechazar la orden.",
          },
    invalidate: [APPROVALS_KEY, ["purchase-orders"], ["procurement-pipeline"]],
  });

  const inbox = inboxQuery.data;
  const pending = inbox?.pending ?? [];
  const visible = pending.filter((row) => matchesSearch(search, `OC-${row.orderId}`, row.supplierName, row.levelName));

  return (
    <div className="space-y-6 p-6">
      <ScreenHeader
        icon={CheckSquare}
        title="Aprobaciones de compra"
        description="Órdenes que esperan aprobación según su monto."
        actions={<SearchBox value={search} onChange={setSearch} placeholder="Buscar orden o proveedor" />}
      />
      <ComprasSubNav />

      <QueryPanel
        query={inboxQuery}
        loadingLabel="Cargando aprobaciones…"
        errorLabel="No se pudieron cargar las aprobaciones."
        isEmpty={visible.length === 0}
        empty={
          <EmptyState
            message={pending.length === 0 ? "No hay órdenes pendientes de aprobación." : "Ninguna orden coincide con la búsqueda."}
          />
        }
      >
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Orden</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Nivel requerido</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => {
              const target = { ...row, id: row.orderId };
              return (
                <TableRow key={row.orderId} className="duration-150">
                  <TableCell className="font-medium">OC-{row.orderId}</TableCell>
                  <TableCell>
                    <Link className="hover:text-primary hover:underline" to={supplierProfilePath(row.supplierId)}>
                      {row.supplierName}
                    </Link>
                  </TableCell>
                  <TableCell className="tabular-nums">{formatIsoDate(row.orderDate)}</TableCell>
                  <TableCell>
                    <p>{row.levelName ?? "Umbral general"}</p>
                    {row.approverRoleLabel ? <p className="text-xs text-muted-foreground">{row.approverRoleLabel}</p> : null}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">{formatMoney(row.total)}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {row.canDecide ? (
                        <>
                          <Button size="sm" onClick={() => decisions.request("approve", target)}>
                            <ThumbsUp className="h-4 w-4" />
                            Aprobar
                          </Button>
                          <RowAction
                            icon={Ban}
                            label={`Rechazar OC-${row.orderId}`}
                            destructive
                            onClick={() => decisions.request("reject", target)}
                          />
                        </>
                      ) : (
                        <Badge variant="neutral">Espera otro nivel</Badge>
                      )}
                      <RowAction icon={Eye} label={`Ver OC-${row.orderId}`} onClick={() => setDetailId(row.orderId)} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </QueryPanel>

      {inbox ? (
        <>
          <ApprovalLevelsPanel levels={inbox.levels} roles={inbox.roles} canManageLevels={inbox.canManageLevels} />
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Decisiones recientes</h2>
            <DataPanel>
              {inbox.recentDecisions.length === 0 ? (
                <EmptyState message="Todavía no hay decisiones registradas." />
              ) : (
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Orden</TableHead>
                      <TableHead>Decisión</TableHead>
                      <TableHead>Nivel</TableHead>
                      <TableHead>Responsable</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inbox.recentDecisions.map((decision) => (
                      <TableRow key={decision.id}>
                        <TableCell className="font-medium">OC-{decision.orderId}</TableCell>
                        <TableCell>
                          <Badge variant={APPROVAL_OUTCOME[decision.outcome].badge}>{APPROVAL_OUTCOME[decision.outcome].label}</Badge>
                        </TableCell>
                        <TableCell>{decision.levelName ?? "Umbral general"}</TableCell>
                        <TableCell className="max-w-[12rem] truncate" title={decision.decidedBy}>
                          {decision.decidedBy}
                        </TableCell>
                        <TableCell className="tabular-nums">{formatDateTime(decision.decidedAt)}</TableCell>
                        <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">
                          {formatMoney(decision.orderTotal)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </DataPanel>
          </section>
        </>
      ) : null}

      <ScreenDialog
        open={detailId != null}
        onClose={() => setDetailId(null)}
        title={`Detalle OC-${detailId ?? ""}`}
        description="Revisa la orden antes de decidir."
        wide
      >
        {detailQuery.isLoading ? <LoadingState label="Cargando detalle…" /> : null}
        {detailQuery.isError ? (
          <ErrorState
            error={detailQuery.error}
            fallback="No se pudo cargar la orden."
            retrying={detailQuery.isFetching}
            onRetry={() => detailQuery.refetch()}
          />
        ) : null}
        {detailQuery.data ? (
          <PurchaseOrderForm defaultPurchaseOrder={detailQuery.data} onSuccess={() => setDetailId(null)} readOnly />
        ) : null}
      </ScreenDialog>
      <ConfirmActionDialog {...decisions.dialog} />
    </div>
  );
}
