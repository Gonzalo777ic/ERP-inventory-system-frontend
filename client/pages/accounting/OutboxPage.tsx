import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, Eye, RefreshCw, RotateCcw } from "lucide-react";
import { AccountingAutomationService } from "@/api/services/accountingAutomationService";
import { AccountingPage, AccountingPanel, Metric } from "@/components/accounting/AccountingPage";
import { useLedgerMutation } from "@/components/accounting/useLedger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  OUTBOX_EVENT_LABELS,
  OUTBOX_SERVICE_LABELS,
  OUTBOX_STATUS_BADGE,
  OUTBOX_STATUS_LABELS,
} from "@/data/outboxLabels";
import type { OutboxMessage, OutboxService, OutboxStatus } from "@/types/accountingAutomation";

const OUTBOX_REFRESH_MS = 10_000;
const ALL_STATUSES = "ALL";
const SERVICES = Object.keys(OUTBOX_SERVICE_LABELS) as OutboxService[];
const STATUSES = Object.keys(OUTBOX_STATUS_LABELS) as OutboxStatus[];

const formatInstant = (value: string | null) => (value ? new Date(value).toLocaleString("es-PE") : "—");
const eventLabel = (type: string) => OUTBOX_EVENT_LABELS[type] ?? type;

function prettyPayload(payload: string) {
  try {
    return JSON.stringify(JSON.parse(payload), null, 2);
  } catch {
    return payload;
  }
}

export default function OutboxPage() {
  const [service, setService] = useState<OutboxService>("commercial");
  const [status, setStatus] = useState<OutboxStatus | null>(null);
  const [detail, setDetail] = useState<OutboxMessage | null>(null);

  const outbox = useQuery({
    queryKey: ["accounting-outbox", service, status],
    queryFn: () => AccountingAutomationService.outbox(service, status),
    refetchInterval: OUTBOX_REFRESH_MS,
  });
  const retry = useLedgerMutation(AccountingAutomationService.retryOutbox, "Evento reencolado");
  const data = outbox.data;
  const rows = data?.messages ?? [];

  return (
    <AccountingPage
      icon={ArrowLeftRight}
      title="Eventos entre servicios"
      description="Entrega de movimientos de stock, compras y costo de ventas entre comercial e inventario."
      actions={
        <>
          <Select
            value={status ?? ALL_STATUSES}
            onValueChange={(value) => setStatus(value === ALL_STATUSES ? null : (value as OutboxStatus))}
          >
            <SelectTrigger className="h-10 sm:w-44" aria-label="Filtrar por estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_STATUSES}>Todos los estados</SelectItem>
              {STATUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {OUTBOX_STATUS_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" className="gap-2" disabled={outbox.isFetching} onClick={() => outbox.refetch()}>
            <RefreshCw className="h-5 w-5" />
            Actualizar
          </Button>
        </>
      }
    >
      <Tabs value={service} onValueChange={(value) => setService(value as OutboxService)}>
        <TabsList>
          {SERVICES.map((value) => (
            <TabsTrigger key={value} value={value}>
              {OUTBOX_SERVICE_LABELS[value]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {data ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Metric label="Pendientes" value={String(data.pending)} />
          <Metric label="Entregados" value={String(data.delivered)} tone="success" />
          <Metric label="Fallidos" value={String(data.failed)} tone={data.failed > 0 ? "danger" : undefined} />
        </div>
      ) : null}

      <AccountingPanel query={outbox} empty={rows.length === 0} emptyText="No hay eventos para mostrar.">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>#</TableHead>
              <TableHead>Evento</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead className="text-center">Estado</TableHead>
              <TableHead className="text-right">Intentos</TableHead>
              <TableHead>Creado</TableHead>
              <TableHead>Último error</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((message) => (
              <TableRow key={message.id}>
                <TableCell className="font-medium tabular-nums">{message.id}</TableCell>
                <TableCell>{eventLabel(message.eventType)}</TableCell>
                <TableCell className="font-mono text-xs">{message.aggregateKey}</TableCell>
                <TableCell className="text-center">
                  <Badge variant={OUTBOX_STATUS_BADGE[message.status]} className="border-0">
                    {OUTBOX_STATUS_LABELS[message.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">{message.attempts}</TableCell>
                <TableCell className="whitespace-nowrap">{formatInstant(message.createdAt)}</TableCell>
                <TableCell className="max-w-xs truncate text-muted-foreground" title={message.lastError ?? undefined}>
                  {message.lastError ?? "—"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Ver evento ${message.id}`}
                      onClick={() => setDetail(message)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {message.status !== "DELIVERED" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        disabled={retry.isPending}
                        onClick={() => retry.mutate({ service, id: message.id })}
                      >
                        <RotateCcw className="h-4 w-4" />
                        Reintentar
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AccountingPanel>

      <Dialog open={detail != null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="rounded-xl max-w-2xl max-h-[90vh] overflow-y-auto">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle>{eventLabel(detail.eventType)}</DialogTitle>
                <DialogDescription className="font-mono text-xs">{detail.eventId}</DialogDescription>
              </DialogHeader>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Próximo intento</dt>
                  <dd>{detail.status === "PENDING" ? formatInstant(detail.nextAttemptAt) : "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Entregado</dt>
                  <dd>{formatInstant(detail.deliveredAt)}</dd>
                </div>
                {detail.lastError ? (
                  <div className="sm:col-span-2">
                    <dt className="text-muted-foreground">Último error</dt>
                    <dd className="break-words text-danger">{detail.lastError}</dd>
                  </div>
                ) : null}
              </dl>
              <pre className="overflow-x-auto rounded-lg bg-muted p-4 text-xs">{prettyPayload(detail.payload)}</pre>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </AccountingPage>
  );
}
