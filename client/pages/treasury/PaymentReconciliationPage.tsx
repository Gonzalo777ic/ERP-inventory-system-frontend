import { PaymentMethodSelect } from "@/components/PaymentMethodSelect";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Link2, Plus, ReceiptText, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { PaymentReconciliationService } from "../../api/services/treasuryLedgerService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import {
  ACCOUNTING_PAYMENT_STATUS_LABELS,
  PAYMENT_DIRECTION_LABELS,
  type AccountingPayment,
  type AccountingPaymentStatus,
} from "../../types/cash/treasuryLedger";
import { EmptyState, ErrorState, LoadingState, Pager } from "../cash/CashUi";
import { ConversionError, ConvertedAmount, conversionOf, formatDay, useConversions } from "./CurrencyConversion";
import { CreatePaymentDialog, ReconcilePaymentDialog, paymentMoney, usePartners } from "./PaymentReconciliationDialogs";
import { CompanyPicker, ConfirmDialog, TreasuryHeader, useTreasuryCompany } from "./TreasuryUi";

const PAGE_SIZE = 20;
const AMOUNT = "text-right font-bold tabular-nums";
const STATUS_VARIANT: Record<AccountingPaymentStatus, "warning" | "success" | "neutral"> = {
  DRAFT: "warning",
  CONFIRMED: "success",
  CANCELLED: "neutral",
};

type Filter = "ALL" | "PENDING" | "DONE";
const FILTERS: Record<Filter, string> = { ALL: "Todos", PENDING: "Por conciliar", DONE: "Conciliados" };
const isPending = (p: AccountingPayment) => p.status === "CONFIRMED" && p.unallocated > 0;
const isDone = (p: AccountingPayment) => p.status === "CONFIRMED" && p.unallocated <= 0;

export default function PaymentReconciliationPage() {
  const company = useTreasuryCompany();
  const { companyId } = company;
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const [reconciling, setReconciling] = useState<AccountingPayment | null>(null);
  const [target, setTarget] = useState<{ payment: AccountingPayment; action: "confirm" | "cancel" } | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [paymentMethodId, setPaymentMethodId] = useState<number | "">("");

  useEffect(() => {
    setPage(0);
    setSelectedId(null);
  }, [companyId, filter]);

  const enabled = companyId !== null;
  const query = useQuery({
    queryKey: ["treasury-accounting-payments", companyId],
    queryFn: () => PaymentReconciliationService.list(companyId!),
    enabled,
  });
  const invoicesQuery = useQuery({
    queryKey: ["treasury-accounting-invoices", companyId],
    queryFn: () => PaymentReconciliationService.listInvoices(companyId!),
    enabled,
  });
  const customers = usePartners("CUSTOMER");
  const suppliers = usePartners("SUPPLIER");
  const partners = new Map([...(customers.data ?? []), ...(suppliers.data ?? [])].map((p) => [p.id, p.tradeName || p.name]));
  const partnerName = (id: number) => partners.get(id) ?? `Partner #${id}`;
  const invoiceName = (id: number) => invoicesQuery.data?.find((i) => i.id === id)?.documentNumber ?? `Factura #${id}`;
  const lookupError = [invoicesQuery, customers, suppliers].find((q) => q.isError);

  const all = query.data ?? [];
  const filtered = all.filter((p) => (filter === "PENDING" ? isPending(p) : filter === "DONE" ? isDone(p) : true));
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const current = Math.min(page, Math.max(totalPages - 1, 0));
  const rows = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const selected = all.find((p) => p.id === selectedId);
  const conversions = useConversions(
    rows.map((p) => conversionOf(p.id, { amount: p.amount, currency: p.currencyCode }, p.paymentDate)),
  );

  const refresh = () => {
    for (const key of ["treasury-accounting-payments", "treasury-accounting-invoices"]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
  const mutation = useMutation({
    mutationFn: () =>
      target!.action === "confirm"
        ? PaymentReconciliationService.confirm(target!.payment.id, Number(paymentMethodId))
        : PaymentReconciliationService.cancel(target!.payment.id),
    onSuccess: (done) => {
      toast.success(`Registro #${done.id}: ${ACCOUNTING_PAYMENT_STATUS_LABELS[done.status]}`);
      setTarget(null);
      refresh();
    },
  });
  const ask = (payment: AccountingPayment, action: "confirm" | "cancel") => {
    mutation.reset();
    setPaymentMethodId(payment.paymentMethodId ?? "");
    setTarget({ payment, action });
  };

  return (
    <div className="p-6 space-y-6">
      <TreasuryHeader
        icon={<ReceiptText className="h-6 w-6 text-primary" />}
        title="Conciliación de pagos"
        subtitle="Asigna cobros y pagos confirmados a las facturas pendientes."
        action={
          <Button className="shadow-md" disabled={!enabled} onClick={() => setCreating(true)}>
            <Plus className="h-5 w-5" />
            Nuevo cobro o pago
          </Button>
        }
      />
      <CompanyPicker company={company} />
      {lookupError ? (
        <ErrorState
          error={lookupError.error}
          fallback="No se pudieron cargar los datos de referencia."
          onRetry={() => void lookupError.refetch()}
        />
      ) : null}
      <ConversionError conversions={conversions} />

      {enabled ? (
        <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
          <div className="flex justify-end border-b border-border p-4">
            <Select value={filter} onValueChange={(value) => setFilter(value as Filter)}>
              <SelectTrigger className="w-48" aria-label="Filtrar por conciliación">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(FILTERS) as Filter[]).map((f) => (
                  <SelectItem key={f} value={f}>
                    {FILTERS[f]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {query.isLoading ? (
            <LoadingState label="Cargando cobros y pagos…" />
          ) : query.isError ? (
            <ErrorState
              error={query.error}
              fallback="No se pudieron cargar los cobros y pagos."
              onRetry={() => void query.refetch()}
            />
          ) : rows.length === 0 ? (
            <EmptyState>No hay cobros ni pagos para mostrar.</EmptyState>
          ) : (
            <>
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead>Registro</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Contraparte</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Importe</TableHead>
                    <TableHead className="text-right">Por conciliar</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((p) => (
                    <TableRow
                      key={p.id}
                      className={`transition-colors duration-150 ${p.id === selectedId ? "bg-muted/60" : ""}`}
                    >
                      <TableCell className="font-medium">
                        <button
                          type="button"
                          className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-pressed={p.id === selectedId}
                          onClick={() => setSelectedId(p.id === selectedId ? null : p.id)}
                        >
                          {PAYMENT_DIRECTION_LABELS[p.direction]} #{p.id}
                        </button>
                        {p.referenceNumber ? (
                          <span className="block text-xs font-normal text-muted-foreground">Ref. {p.referenceNumber}</span>
                        ) : null}
                      </TableCell>
                      <TableCell>{formatDay(p.paymentDate)}</TableCell>
                      <TableCell>{partnerName(p.partnerId)}</TableCell>
                      <TableCell>
                        <Badge variant={isDone(p) ? "info" : STATUS_VARIANT[p.status]}>
                          {isDone(p) ? "Conciliado" : ACCOUNTING_PAYMENT_STATUS_LABELS[p.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className={AMOUNT}>
                        {paymentMoney(p.amount, p.currencyCode)}
                        <ConvertedAmount result={conversions.get(p.id)} />
                      </TableCell>
                      <TableCell className={AMOUNT}>
                        {p.status === "CANCELLED" ? "—" : paymentMoney(p.unallocated, p.currencyCode)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {p.status === "DRAFT" ? (
                          <Button variant="ghost" size="icon" aria-label={`Confirmar registro #${p.id}`} onClick={() => ask(p, "confirm")}>
                            <Check className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {isPending(p) ? (
                          <Button variant="ghost" size="icon" aria-label={`Conciliar registro #${p.id}`} onClick={() => setReconciling(p)}>
                            <Link2 className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {p.status !== "CANCELLED" && p.allocations.length === 0 ? (
                          <Button variant="ghost" size="icon" aria-label={`Cancelar registro #${p.id}`} onClick={() => ask(p, "cancel")}>
                            <X className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pager page={current} totalPages={totalPages} onChange={setPage} />
            </>
          )}
        </section>
      ) : null}

      {selected ? (
        <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
          <div className="border-b border-border p-4">
            <h2 className="text-2xl font-bold">Facturas conciliadas · #{selected.id}</h2>
            <p className="text-sm text-muted-foreground tabular-nums">
              Conciliado {paymentMoney(selected.allocatedAmount, selected.currencyCode)}
            </p>
          </div>
          {selected.allocations.length === 0 ? (
            <EmptyState>Este registro no tiene facturas conciliadas.</EmptyState>
          ) : (
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Factura</TableHead>
                  <TableHead className="text-right">Importe</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selected.allocations.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{invoiceName(a.invoiceId)}</TableCell>
                    <TableCell className={AMOUNT}>{paymentMoney(a.amount, selected.currencyCode)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      ) : null}

      {creating && companyId !== null ? (
        <CreatePaymentDialog
          companyId={companyId}
          onClose={() => setCreating(false)}
          onDone={() => {
            setFilter("ALL");
            setPage(0);
            refresh();
          }}
        />
      ) : null}
      {reconciling ? (
        <ReconcilePaymentDialog
          payment={reconciling}
          partnerName={partnerName(reconciling.partnerId)}
          onClose={() => setReconciling(null)}
          onDone={refresh}
        />
      ) : null}
      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title={`${target?.action === "cancel" ? "Cancelar" : "Confirmar"} registro #${target?.payment.id ?? ""}`}
        description={
          target?.action === "cancel"
            ? "El registro quedará cancelado en el historial."
            : "El registro quedará listo para conciliarse con facturas."
        }
        confirmLabel={target?.action === "cancel" ? "Cancelar registro" : "Confirmar"}
        destructive={target?.action === "cancel"}
        pending={mutation.isPending}
        error={mutation.error}
        disabled={target?.action === "confirm" && paymentMethodId === ""}
        onConfirm={() => mutation.mutate()}
      >
        {target?.action === "confirm" ? (
          <PaymentMethodSelect id="confirm-payment-method" value={paymentMethodId} onChange={setPaymentMethodId} disabled={mutation.isPending} />
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
