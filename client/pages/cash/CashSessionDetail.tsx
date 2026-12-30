import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, Ban, Wallet } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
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
  CASH_MOVEMENT_STATUS_LABELS,
  CASH_MOVEMENT_TYPE_LABELS,
  type CashMoney,
  type CashMovementResponse,
  type CashSessionResponse,
} from "../../types/cash/session";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  ReasonDialog,
  formatInstant,
  moneyLabel,
} from "./CashUi";

function Metric({ label, value, tone }: { label: string; value: CashMoney | null; tone?: string }) {
  return (
    <li className="rounded-lg border border-border bg-card p-4 shadow-xl">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`text-2xl font-bold text-right tabular-nums ${tone ?? ""}`}>{moneyLabel(value)}</p>
    </li>
  );
}

export function CashSessionDetail({ session }: { session: CashSessionResponse }) {
  const queryClient = useQueryClient();
  const [voiding, setVoiding] = useState<CashMovementResponse | null>(null);
  const isOpen = session.status === "OPEN";

  const movementsQuery = useQuery({
    queryKey: ["cash-movements", session.id],
    queryFn: () => CashSessionService.listMovements(session.id),
  });
  const movements = movementsQuery.data ?? [];

  const voidMutation = useMutation({
    mutationFn: (reason: string) => CashSessionService.voidMovement(voiding!.id, { reason }),
    onSuccess: () => {
      toast.success("Movimiento anulado con compensación");
      setVoiding(null);
      for (const key of [
        "cash-movements",
        "cash-session",
        "cash-sessions",
        "cash-open-session",
        "treasury-payables",
        "treasury-cash-flow",
        "accounting-ap",
      ]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Fondo de apertura" value={session.openingCash} />
        <Metric label="Ingresos en efectivo" value={session.incomeTotal} tone="text-success" />
        <Metric label="Egresos en efectivo" value={session.expenseTotal} tone="text-danger" />
        <Metric label="Efectivo esperado" value={session.expectedCash} />
      </ul>
      {session.nonCashNet && session.nonCashNet.amount !== 0 ? (
        <p className="text-sm text-muted-foreground">
          Otros métodos de pago, fuera del efectivo esperado:{" "}
          <span className="font-bold text-foreground tabular-nums">{moneyLabel(session.nonCashNet)}</span>
        </p>
      ) : null}
      {isOpen ? null : (
        <ul className="grid gap-4 sm:grid-cols-2">
          <Metric label="Contado" value={session.countedCash} />
          <Metric label="Diferencia" value={session.difference} />
        </ul>
      )}
      <p className="text-sm text-muted-foreground">
        Abierta por {session.openedBy} el {formatInstant(session.openedAt)}
        {session.closedAt ? ` · Cerrada por ${session.closedBy} el ${formatInstant(session.closedAt)}` : ""}
        {session.differenceNote ? ` · Nota: ${session.differenceNote}` : ""}
      </p>

      <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border p-4">
          <Wallet className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold">Movimientos · sesión #{session.id}</h2>
        </div>
        {movementsQuery.isLoading ? (
          <LoadingState label="Cargando movimientos…" />
        ) : movementsQuery.isError ? (
          <ErrorState
            error={movementsQuery.error}
            fallback="No se pudieron cargar los movimientos."
            onRetry={() => void movementsQuery.refetch()}
          />
        ) : movements.length === 0 ? (
          <EmptyState>Sin movimientos en esta sesión.</EmptyState>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead>Método</TableHead>
                <TableHead className="text-right">Monto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((mov) => (
                <TableRow key={mov.id} className="transition-colors duration-150">
                  <TableCell>{formatInstant(mov.occurredAt ?? mov.movementDate)}</TableCell>
                  <TableCell>
                    <Badge variant="info">{CASH_MOVEMENT_TYPE_LABELS[mov.type]}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">
                    {mov.concept ?? "—"}
                    {mov.externalReference ? (
                      <span className="block text-xs text-muted-foreground">
                        Ref. {mov.externalReference}
                      </span>
                    ) : null}
                    {mov.compensatesMovementId ? (
                      <span className="block text-xs text-muted-foreground">
                        Compensa el movimiento #{mov.compensatesMovementId}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    {mov.paymentMethodName ?? "—"}
                    {mov.affectsCash ? null : (
                      <span className="block text-xs text-muted-foreground">No afecta el efectivo</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-bold tabular-nums">
                    <span className="inline-flex items-center justify-end gap-1">
                      {mov.signedEffect.amount > 0 ? (
                        <ArrowDownLeft className="h-4 w-4 text-success" aria-hidden />
                      ) : mov.signedEffect.amount < 0 ? (
                        <ArrowUpRight className="h-4 w-4 text-danger" aria-hidden />
                      ) : null}
                      {moneyLabel(mov.amount)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        mov.status === "ANNULLED"
                          ? "danger"
                          : mov.status === "PENDING"
                            ? "warning"
                            : "success"
                      }
                    >
                      {CASH_MOVEMENT_STATUS_LABELS[mov.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {isOpen && mov.voidable ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Anular movimiento #${mov.id}`}
                        onClick={() => {
                          voidMutation.reset();
                          setVoiding(mov);
                        }}
                      >
                        <Ban className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <ReasonDialog
        open={voiding !== null}
        onOpenChange={(open) => {
          if (!open) setVoiding(null);
        }}
        title={`Anular movimiento #${voiding?.id ?? ""}`}
        description="El movimiento queda en el historial y se registra una compensación."
        confirmLabel="Anular movimiento"
        pending={voidMutation.isPending}
        error={voidMutation.error}
        onConfirm={(reason) => voidMutation.mutate(reason)}
      />
    </>
  );
}
