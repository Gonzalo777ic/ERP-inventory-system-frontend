import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Undo2, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { PosService } from "../../api/services/posService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { POS_RETURN_STATUS_LABELS, type PosReturnResponse } from "../../types/pos/ticket";
import {
  EmptyState,
  ErrorState,
  FormError,
  LoadingState,
  Pager,
  SubmitButton,
  formatInstant,
  moneyLabel,
} from "../cash/CashUi";

export function useInvalidatePosLedger() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of [
      "pos-tickets",
      "pos-ticket",
      "pos-returns",
      "cash-movements",
      "cash-session",
      "cash-sessions",
      "cash-open-session",
    ]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
}

type ReturnAction = "confirm" | "cancel";

export function PosReturnsTable({
  rows,
  lineName,
}: {
  rows: PosReturnResponse[];
  lineName?: (ticketLineId: number) => string;
}) {
  const invalidate = useInvalidatePosLedger();
  const [target, setTarget] = useState<{ row: PosReturnResponse; action: ReturnAction } | null>(null);
  const mutation = useMutation({
    mutationFn: () =>
      target!.action === "confirm"
        ? PosService.confirmReturn(target!.row.id)
        : PosService.cancelReturn(target!.row.id),
    onSuccess: (updated) => {
      toast.success(`Devolución #${updated.id}: ${POS_RETURN_STATUS_LABELS[updated.status]}`);
      setTarget(null);
      invalidate();
    },
  });
  const ask = (row: PosReturnResponse, action: ReturnAction) => {
    mutation.reset();
    setTarget({ row, action });
  };
  const confirming = target?.action === "confirm";

  return (
    <>
      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            <TableHead>Id</TableHead>
            <TableHead>Ticket</TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead>Motivo</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Reembolso</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} className="transition-colors duration-150">
              <TableCell className="font-medium">#{row.id}</TableCell>
              <TableCell>#{row.ticketId}</TableCell>
              <TableCell>{formatInstant(row.confirmedAt ?? row.createdAt)}</TableCell>
              <TableCell>
                {row.reason}
                {lineName
                  ? row.lines.map((line) => (
                      <span key={line.id} className="block text-xs text-muted-foreground">
                        {lineName(line.ticketLineId)} ×{line.quantity} · {moneyLabel(line.refundAmount)}
                      </span>
                    ))
                  : null}
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    row.status === "CONFIRMED" ? "success" : row.status === "DRAFT" ? "warning" : "neutral"
                  }
                >
                  {POS_RETURN_STATUS_LABELS[row.status]}
                </Badge>
              </TableCell>
              <TableCell className="text-right font-bold tabular-nums">
                {moneyLabel(row.refundTotal)}
              </TableCell>
              <TableCell className="text-right whitespace-nowrap">
                {row.status === "DRAFT" ? (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Confirmar devolución #${row.id}`}
                      onClick={() => ask(row, "confirm")}
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Cancelar devolución #${row.id}`}
                      onClick={() => ask(row, "cancel")}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Dialog open={target !== null} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent className="sm:max-w-sm rounded-xl">
          <DialogHeader className="border-b border-border pb-3">
            <DialogTitle>
              {confirming ? "Confirmar" : "Cancelar"} devolución #{target?.row.id}
            </DialogTitle>
            <DialogDescription>
              {confirming
                ? `Se reembolsará ${moneyLabel(target?.row.refundTotal)}.`
                : "El borrador quedará cancelado en el historial."}
            </DialogDescription>
          </DialogHeader>
          <FormError error={mutation.error} fallback="No se pudo actualizar la devolución." />
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)}>
              Volver
            </Button>
            <SubmitButton
              pending={mutation.isPending}
              destructive={!confirming}
              onClick={() => mutation.mutate()}
            >
              {confirming ? "Confirmar devolución" : "Cancelar devolución"}
            </SubmitButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function PosReturnsPanel({ posConfigId }: { posConfigId: number }) {
  const [page, setPage] = useState(0);
  const returnsQuery = useQuery({
    queryKey: ["pos-returns", "config", posConfigId, page],
    queryFn: () => PosService.listReturns(posConfigId, page),
  });
  const rows = returnsQuery.data?.content ?? [];

  return (
    <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
      <div className="flex items-center gap-3 border-b border-border p-4">
        <Undo2 className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold">Devoluciones</h2>
      </div>
      {returnsQuery.isLoading ? (
        <LoadingState label="Cargando devoluciones…" />
      ) : returnsQuery.isError ? (
        <ErrorState
          error={returnsQuery.error}
          fallback="No se pudieron cargar las devoluciones."
          onRetry={() => void returnsQuery.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState>No hay devoluciones. Crea una desde el detalle de un ticket.</EmptyState>
      ) : (
        <>
          <PosReturnsTable rows={rows} />
          <Pager page={page} totalPages={returnsQuery.data?.totalPages ?? 0} onChange={setPage} />
        </>
      )}
    </section>
  );
}
