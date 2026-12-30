import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Ban, Receipt, Undo2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { PosService } from "../../api/services/posService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  POS_RETURNABLE_STATUSES,
  POS_REVERSAL_KIND_LABELS,
  POS_TICKET_STATUS_LABELS,
  type PosTicketStatus,
} from "../../types/pos/ticket";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Pager,
  ReasonDialog,
  formatInstant,
  moneyLabel,
} from "../cash/CashUi";
import { PosTotals } from "./PosCheckout";
import { PosReturnDialog } from "./PosReturnDialog";
import { PosReturnsTable, useInvalidatePosLedger } from "./PosReturns";

const ALL_STATUSES = "ALL";
const STATUS_OPTIONS = Object.keys(POS_TICKET_STATUS_LABELS) as PosTicketStatus[];

const STATUS_VARIANT: Record<PosTicketStatus, "success" | "warning" | "danger" | "neutral"> = {
  DRAFT: "neutral",
  POSTED: "success",
  PARTIALLY_RETURNED: "warning",
  RETURNED: "neutral",
  VOIDED: "danger",
};

function StatusBadge({ status }: { status: PosTicketStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{POS_TICKET_STATUS_LABELS[status]}</Badge>;
}

function TicketDetail({ ticketId }: { ticketId: number }) {
  const invalidate = useInvalidatePosLedger();
  const [returnOpen, setReturnOpen] = useState(false);
  const [voidOpen, setVoidOpen] = useState(false);

  const ticketQuery = useQuery({
    queryKey: ["pos-ticket", ticketId],
    queryFn: () => PosService.getTicket(ticketId),
  });
  const returnsQuery = useQuery({
    queryKey: ["pos-returns", "ticket", ticketId],
    queryFn: () => PosService.listReturnsByTicket(ticketId),
  });
  const methodsQuery = useQuery({
    queryKey: ["treasury-payment-methods"],
    queryFn: () => PosService.listPaymentMethods(),
  });
  const voidMutation = useMutation({
    mutationFn: (reason: string) => PosService.voidTicket(ticketId, { reason }),
    onSuccess: () => {
      toast.success(`Ticket #${ticketId} anulado`);
      setVoidOpen(false);
      invalidate();
    },
  });

  if (ticketQuery.isLoading) return <LoadingState label="Cargando ticket…" />;
  if (ticketQuery.isError) {
    return (
      <ErrorState
        error={ticketQuery.error}
        fallback="No se pudo cargar el ticket."
        onRetry={() => void ticketQuery.refetch()}
      />
    );
  }
  const ticket = ticketQuery.data;
  if (!ticket) return null;
  const returns = returnsQuery.data ?? [];
  const methodName = (id: number) =>
    methodsQuery.data?.find((m) => m.id === id)?.name ?? `Método #${id}`;

  return (
    <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold">Ticket #{ticket.id}</h2>
          <StatusBadge status={ticket.status} />
        </div>
        <div className="flex flex-wrap gap-4">
          <Button
            variant="outline"
            disabled={ticket.status !== "POSTED"}
            onClick={() => {
              voidMutation.reset();
              setVoidOpen(true);
            }}
          >
            <Ban className="h-5 w-5" />
            Anular
          </Button>
          <Button
            className="shadow-md"
            disabled={!POS_RETURNABLE_STATUSES.includes(ticket.status)}
            onClick={() => setReturnOpen(true)}
          >
            <Undo2 className="h-5 w-5" />
            Devolver
          </Button>
        </div>
      </div>

      <div className="grid gap-6 p-4 lg:grid-cols-[1.4fr_1fr]">
        <ul className="space-y-2 text-sm">
          {ticket.lines.map((line) => (
            <li key={line.id} className="flex justify-between gap-3">
              <div>
                <p className="font-medium">
                  {line.productName} <span className="text-muted-foreground">×{line.quantity}</span>
                </p>
                {line.quantityReturned > 0 ? (
                  <p className="text-xs text-muted-foreground">Devueltos: {line.quantityReturned}</p>
                ) : null}
              </div>
              <p className="font-bold text-right tabular-nums">{moneyLabel(line.lineNet)}</p>
            </li>
          ))}
        </ul>
        <div className="space-y-3">
          <PosTotals ticket={ticket} />
          {methodsQuery.isError ? (
            <ErrorState
              error={methodsQuery.error}
              fallback="No se pudieron cargar los métodos de pago."
              onRetry={() => void methodsQuery.refetch()}
            />
          ) : (
            <ul className="space-y-1 text-sm">
              {ticket.payments.map((payment) => (
                <li key={payment.id} className="flex justify-between">
                  <span className="text-muted-foreground">{methodName(payment.paymentMethodId)}</span>
                  <span className="font-bold tabular-nums">{moneyLabel(payment.amount)}</span>
                </li>
              ))}
            </ul>
          )}
          {ticket.cashSessionId ? (
            <p className="text-xs text-muted-foreground">Sesión de caja #{ticket.cashSessionId}</p>
          ) : null}
          {ticket.reversals.map((reversal) => (
            <p key={reversal.id} className="text-xs text-muted-foreground">
              {POS_REVERSAL_KIND_LABELS[reversal.kind]} {moneyLabel(reversal.amount)} ·{" "}
              {reversal.reason} · {formatInstant(reversal.createdAt)}
            </p>
          ))}
        </div>
      </div>

      <div className="border-t border-border">
        <h3 className="p-4 font-semibold">Devoluciones del ticket</h3>
        {returnsQuery.isLoading ? (
          <LoadingState label="Cargando devoluciones…" />
        ) : returnsQuery.isError ? (
          <ErrorState
            error={returnsQuery.error}
            fallback="No se pudieron cargar las devoluciones."
            onRetry={() => void returnsQuery.refetch()}
          />
        ) : returns.length === 0 ? (
          <EmptyState>Este ticket no tiene devoluciones.</EmptyState>
        ) : (
          <PosReturnsTable
            rows={returns}
            lineName={(id) => ticket.lines.find((l) => l.id === id)?.productName ?? `Línea #${id}`}
          />
        )}
      </div>

      <PosReturnDialog open={returnOpen} onOpenChange={setReturnOpen} ticket={ticket} onDone={invalidate} />
      <ReasonDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title={`Anular ticket #${ticket.id}`}
        description="Se genera un documento de reverso y el ticket permanece en el historial."
        confirmLabel="Anular ticket"
        pending={voidMutation.isPending}
        error={voidMutation.error}
        onConfirm={(reason) => voidMutation.mutate(reason)}
      />
    </section>
  );
}

export function PosTicketsPanel({ posConfigId }: { posConfigId: number }) {
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState<PosTicketStatus | typeof ALL_STATUSES>(ALL_STATUSES);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const ticketsQuery = useQuery({
    queryKey: ["pos-tickets", posConfigId, status, page],
    queryFn: () =>
      PosService.listTickets(posConfigId, page, status === ALL_STATUSES ? undefined : status),
  });
  const tickets = ticketsQuery.data?.content ?? [];

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Receipt className="h-6 w-6 text-primary" />
            <h2 className="text-2xl font-bold">Tickets</h2>
          </div>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as PosTicketStatus | typeof ALL_STATUSES);
              setPage(0);
            }}
          >
            <SelectTrigger className="sm:w-56" aria-label="Filtrar tickets por estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_STATUSES}>Todos los estados</SelectItem>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {POS_TICKET_STATUS_LABELS[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {ticketsQuery.isLoading ? (
          <LoadingState label="Cargando tickets…" />
        ) : ticketsQuery.isError ? (
          <ErrorState
            error={ticketsQuery.error}
            fallback="No se pudieron cargar los tickets."
            onRetry={() => void ticketsQuery.refetch()}
          />
        ) : tickets.length === 0 ? (
          <EmptyState>No hay tickets para mostrar.</EmptyState>
        ) : (
          <>
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Id</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map((row) => (
                  <TableRow
                    key={row.id}
                    tabIndex={0}
                    aria-selected={row.id === selectedId}
                    className={`cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      row.id === selectedId ? "bg-muted/60" : ""
                    }`}
                    onClick={() => setSelectedId(row.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(row.id);
                      }
                    }}
                  >
                    <TableCell className="font-medium">#{row.id}</TableCell>
                    <TableCell>{formatInstant(row.postedAt ?? row.openedAt)}</TableCell>
                    <TableCell>
                      <StatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums">
                      {moneyLabel(row.grandTotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pager page={page} totalPages={ticketsQuery.data?.totalPages ?? 0} onChange={setPage} />
          </>
        )}
      </section>
      {selectedId !== null ? <TicketDetail key={selectedId} ticketId={selectedId} /> : null}
    </div>
  );
}
