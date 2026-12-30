import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Banknote, Check, Plus, Send, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
import { TreasuryService } from "../../api/services/treasuryService";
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
  MASS_PAYMENT_STATUS_LABELS,
  type MassPaymentStatus,
  type MassVendorPaymentResponse,
} from "../../types/cash/treasury";
import { EmptyState, ErrorState, LoadingState, Pager, formatInstant, moneyLabel } from "../cash/CashUi";
import { ConversionError, ConvertedAmount, conversionOf, instantDay, useConversions } from "./CurrencyConversion";
import { MassVendorPaymentDialog } from "./MassVendorPaymentDialog";
import {
  CompanyPicker,
  ConfirmDialog,
  TreasuryHeader,
  useInvalidateTreasury,
  useTreasuryCompany,
} from "./TreasuryUi";

const STATUS_VARIANT: Record<MassPaymentStatus, "warning" | "info" | "success" | "neutral"> = {
  DRAFT: "warning",
  CONFIRMED: "info",
  POSTED: "success",
  CANCELLED: "neutral",
};

type Action = "confirm" | "post" | "cancel";

const ACTIONS: Record<Action, { label: string; description: string }> = {
  confirm: { label: "Confirmar lote", description: "El lote quedará listo para contabilizarse." },
  post: {
    label: "Contabilizar lote",
    description: "Se registrará un egreso por cada pago y se reducirá el saldo de las cuentas por pagar vinculadas.",
  },
  cancel: { label: "Cancelar lote", description: "El lote quedará cancelado en el historial." },
};

export default function MassVendorPaymentsPage() {
  const company = useTreasuryCompany();
  const { companyId } = company;
  const invalidate = useInvalidateTreasury();
  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [target, setTarget] = useState<{ row: MassVendorPaymentResponse; action: Action } | null>(null);

  useEffect(() => {
    setPage(0);
    setSelectedId(null);
  }, [companyId]);

  const enabled = companyId !== null;
  const paymentsQuery = useQuery({
    queryKey: ["treasury-payments", companyId, page],
    queryFn: () => TreasuryService.listPayments(companyId!, page),
    enabled,
  });
  const methodsQuery = useQuery({
    queryKey: ["treasury-payment-methods"],
    queryFn: () => CashSessionService.listPaymentMethods(),
  });
  const suppliersQuery = useQuery({
    queryKey: ["treasury-suppliers"],
    queryFn: () => TreasuryService.listSuppliers(),
  });
  const registersQuery = useQuery({
    queryKey: ["cash-registers", companyId],
    queryFn: () => CashSessionService.listRegisters(companyId!),
    enabled,
  });
  const banksQuery = useQuery({
    queryKey: ["treasury-banks", companyId],
    queryFn: () => TreasuryService.listBankAccounts(companyId!),
    enabled,
  });

  const mutation = useMutation({
    mutationFn: () => {
      const { row, action } = target!;
      if (action === "confirm") return TreasuryService.confirmPayment(row.id);
      if (action === "post") return TreasuryService.postPayment(row.id);
      return TreasuryService.cancelPayment(row.id);
    },
    onSuccess: (done) => {
      toast.success(`Lote ${done.reference}: ${MASS_PAYMENT_STATUS_LABELS[done.status]}`);
      setTarget(null);
      invalidate();
    },
  });
  const ask = (row: MassVendorPaymentResponse, action: Action) => {
    mutation.reset();
    setTarget({ row, action });
  };

  const rows = paymentsQuery.data?.content ?? [];
  const selected = rows.find((row) => row.id === selectedId);
  const paymentDay = (row: MassVendorPaymentResponse) => instantDay(row.postedAt ?? row.confirmedAt ?? row.createdAt);
  const conversions = useConversions([
    ...rows.map((row) => conversionOf(row.id, row.total, paymentDay(row))),
    ...(selected?.lines ?? []).map((line) => conversionOf(`line-${line.id}`, line.amount, paymentDay(selected!))),
  ]);
  const lookupError = [methodsQuery, suppliersQuery, registersQuery, banksQuery].find((q) => q.isError);
  const methodLabel = (id: number) => methodsQuery.data?.find((m) => m.id === id)?.name ?? `Método #${id}`;
  const supplierLabel = (id: number) => {
    const s = suppliersQuery.data?.find((x) => x.id === id);
    return s ? s.tradeName || s.name : `Proveedor #${id}`;
  };
  const sourceLabel = (row: MassVendorPaymentResponse) => {
    if (row.bankAccountId !== null) {
      const b = banksQuery.data?.find((x) => x.id === row.bankAccountId);
      return b ? `Banco ${b.code}` : `Banco #${row.bankAccountId}`;
    }
    if (row.cashRegisterId !== null) {
      const r = registersQuery.data?.find((x) => x.id === row.cashRegisterId);
      return r ? `Caja ${r.code}` : `Caja #${row.cashRegisterId}`;
    }
    return "—";
  };

  return (
    <div className="p-6 space-y-6">
      <TreasuryHeader
        icon={<Banknote className="h-6 w-6 text-primary" />}
        title="Pagos masivos a proveedores"
        subtitle="Lotes de pago desde banco o caja."
        action={
          <Button className="shadow-md" disabled={!enabled} onClick={() => setCreateOpen(true)}>
            <Plus className="h-5 w-5" />
            Nuevo lote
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
          {paymentsQuery.isLoading ? (
            <LoadingState label="Cargando lotes…" />
          ) : paymentsQuery.isError ? (
            <ErrorState
              error={paymentsQuery.error}
              fallback="No se pudieron cargar los lotes."
              onRetry={() => void paymentsQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <EmptyState>No hay lotes de pago registrados.</EmptyState>
          ) : (
            <>
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead>Referencia</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Método</TableHead>
                    <TableHead>Origen</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow
                      key={row.id}
                      tabIndex={0}
                      aria-selected={row.id === selectedId}
                      className={`cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        row.id === selectedId ? "bg-muted/60" : ""
                      }`}
                      onClick={() => setSelectedId(row.id)}
                      onKeyDown={(e) => {
                        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          setSelectedId(row.id);
                        }
                      }}
                    >
                      <TableCell className="font-medium">{row.reference}</TableCell>
                      <TableCell>
                        {formatInstant(row.cancelledAt ?? row.postedAt ?? row.confirmedAt ?? row.createdAt)}
                      </TableCell>
                      <TableCell>{methodLabel(row.paymentMethodId)}</TableCell>
                      <TableCell>{sourceLabel(row)}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[row.status]}>{MASS_PAYMENT_STATUS_LABELS[row.status]}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold tabular-nums">
                        {moneyLabel(row.total)}
                        <ConvertedAmount result={conversions.get(row.id)} />
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {row.status === "DRAFT" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Confirmar lote ${row.reference}`}
                            onClick={() => ask(row, "confirm")}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {row.status === "CONFIRMED" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Contabilizar lote ${row.reference}`}
                            onClick={() => ask(row, "post")}
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {row.status === "DRAFT" || row.status === "CONFIRMED" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Cancelar lote ${row.reference}`}
                            onClick={() => ask(row, "cancel")}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pager page={page} totalPages={paymentsQuery.data?.totalPages ?? 0} onChange={setPage} />
            </>
          )}
        </section>
      ) : null}

      {selected ? (
        <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
          <div className="border-b border-border p-4">
            <h2 className="text-2xl font-bold">Lote {selected.reference}</h2>
            {selected.concept ? <p className="text-sm text-muted-foreground">{selected.concept}</p> : null}
          </div>
          {selected.lines.length === 0 ? (
            <EmptyState>El lote no tiene pagos.</EmptyState>
          ) : (
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Proveedor</TableHead>
                  <TableHead>Cuenta por pagar</TableHead>
                  <TableHead>Concepto</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selected.lines.map((line) => (
                  <TableRow key={line.id}>
                    <TableCell className="font-medium">{supplierLabel(line.partnerId)}</TableCell>
                    <TableCell>{line.payableDocumentId ? `#${line.payableDocumentId}` : "—"}</TableCell>
                    <TableCell>{line.concept ?? "—"}</TableCell>
                    <TableCell className="text-right font-bold tabular-nums">
                      {moneyLabel(line.amount)}
                      <ConvertedAmount result={conversions.get(`line-${line.id}`)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      ) : null}

      {companyId !== null ? (
        <MassVendorPaymentDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          companyId={companyId}
          onDone={() => {
            setPage(0);
            invalidate();
          }}
        />
      ) : null}
      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title={target ? `${ACTIONS[target.action].label} ${target.row.reference}` : ""}
        description={target ? ACTIONS[target.action].description : ""}
        confirmLabel={target ? ACTIONS[target.action].label : ""}
        destructive={target?.action === "cancel"}
        pending={mutation.isPending}
        error={mutation.error}
        onConfirm={() => mutation.mutate()}
      />
    </div>
  );
}
