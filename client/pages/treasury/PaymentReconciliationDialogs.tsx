import { PaymentMethodSelect, useRequiresReference } from "@/components/PaymentMethodSelect";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { PaymentReconciliationService } from "../../api/services/treasuryLedgerService";
import { Button } from "../../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import {
  PAYMENT_DIRECTION_LABELS,
  type AccountingPayment,
  type PaymentCandidate,
  type PaymentDirection,
} from "../../types/cash/treasuryLedger";
import { EmptyState, ErrorState, FormError, LoadingState, SubmitButton, moneyLabel, parseAmount } from "../cash/CashUi";
import { formatDay, localIsoDate, useExchangeSettings } from "./CurrencyConversion";
import { LookupField } from "./TreasuryUi";

const CURRENCY_LENGTH = 3;
const MONEY_DECIMALS = 2;
const DIRECTIONS = Object.keys(PAYMENT_DIRECTION_LABELS) as PaymentDirection[];

export const paymentMoney = (amount: number, currency: string) => moneyLabel({ amount, currency });

export function usePartners(type: "CUSTOMER" | "SUPPLIER") {
  return useQuery({
    queryKey: ["treasury-partners", type],
    queryFn: () => PaymentReconciliationService.listPartners(type),
  });
}

export function CreatePaymentDialog({ companyId, onClose, onDone }: {
  companyId: number;
  onClose: () => void;
  onDone: (payment: AccountingPayment) => void;
}) {
  const settings = useExchangeSettings();
  const [direction, setDirection] = useState<PaymentDirection>("INBOUND");
  const [partnerId, setPartnerId] = useState<number | "">("");
  const [date, setDate] = useState(localIsoDate());
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [paymentMethodId, setPaymentMethodId] = useState<number | "">("");
  const requiresReference = useRequiresReference(paymentMethodId);
  const customers = usePartners("CUSTOMER");
  const suppliers = usePartners("SUPPLIER");
  const shownCurrency = currency ?? settings.data?.baseCurrency ?? "";
  const parsed = parseAmount(amount);
  const mutation = useMutation({
    mutationFn: () =>
      PaymentReconciliationService.create({
        companyId,
        partnerId: Number(partnerId),
        direction,
        paymentDate: date,
        amount: parsed!,
        currencyCode: shownCurrency,
        referenceNumber: reference.trim() || null,
        paymentMethodId: Number(paymentMethodId),
      }),
    onSuccess: (created) => {
      toast.success(`${PAYMENT_DIRECTION_LABELS[created.direction]} #${created.id} creado`);
      onClose();
      onDone(created);
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Nuevo cobro o pago</DialogTitle>
          <DialogDescription>Se crea en borrador y se concilia después de confirmarlo.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="payment-direction">Tipo</Label>
            <Select
              value={direction}
              onValueChange={(value) => {
                setDirection(value as PaymentDirection);
                setPartnerId("");
              }}
            >
              <SelectTrigger id="payment-direction">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DIRECTIONS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {PAYMENT_DIRECTION_LABELS[d]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <LookupField
            id="payment-partner"
            label={direction === "INBOUND" ? "Cliente" : "Proveedor"}
            query={direction === "INBOUND" ? customers : suppliers}
            toOption={(p) => ({
              value: p.id,
              label: p.tradeName || p.name,
              keywords: `${p.name} ${p.documentNumber ?? ""}`,
            })}
            value={partnerId}
            onChange={setPartnerId}
            empty="No hay registros disponibles."
          />
          <PaymentMethodSelect id="payment-method" value={paymentMethodId} onChange={setPaymentMethodId} disabled={mutation.isPending} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="payment-date">Fecha</Label>
              <Input id="payment-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payment-reference">{requiresReference ? "Referencia *" : "Referencia (opcional)"}</Label>
              <Input id="payment-reference" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payment-amount">Importe</Label>
              <Input id="payment-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payment-currency">Moneda</Label>
              <Input
                id="payment-currency"
                maxLength={CURRENCY_LENGTH}
                value={shownCurrency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
              />
            </div>
          </div>
          <FormError error={mutation.error} fallback="No se pudo crear el registro." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            disabled={partnerId === "" || !date || !parsed || shownCurrency.length !== CURRENCY_LENGTH || paymentMethodId === "" || (requiresReference && !reference.trim())}
            onClick={() => mutation.mutate()}
          >
            Crear
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AllocationForm({ payment, candidates, onClose, onDone }: {
  payment: AccountingPayment;
  candidates: PaymentCandidate[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [values, setValues] = useState<Record<number, string>>(() =>
    Object.fromEntries(
      candidates.map((c) => [c.invoiceId, c.suggested > 0 ? Number(c.suggested).toFixed(MONEY_DECIMALS) : ""]),
    ),
  );
  const filled = candidates.filter((c) => (values[c.invoiceId] ?? "").trim() !== "");
  const invalid = filled.some((c) => parseAmount(values[c.invoiceId]) === null);
  const allocations = filled
    .map((c) => ({ invoiceId: c.invoiceId, amount: parseAmount(values[c.invoiceId]) ?? 0 }))
    .filter((a) => a.amount > 0);
  const mutation = useMutation({
    mutationFn: () => PaymentReconciliationService.reconcile(payment.id, allocations),
    onSuccess: () => {
      toast.success(`Registro #${payment.id} conciliado`);
      onClose();
      onDone();
    },
  });

  return (
    <>
      <div className="space-y-4 py-2">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Factura</TableHead>
              <TableHead>Vence</TableHead>
              <TableHead className="text-right">Pendiente</TableHead>
              <TableHead className="w-36">A conciliar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {candidates.map((c) => (
              <TableRow key={c.invoiceId}>
                <TableCell className="font-medium">{c.documentNumber}</TableCell>
                <TableCell>{formatDay(c.dueDate)}</TableCell>
                <TableCell className="text-right font-bold tabular-nums">{paymentMoney(c.residual, c.currencyCode)}</TableCell>
                <TableCell>
                  <Input
                    inputMode="decimal"
                    aria-label={`Importe a conciliar con ${c.documentNumber}`}
                    value={values[c.invoiceId] ?? ""}
                    onChange={(e) => setValues((prev) => ({ ...prev, [c.invoiceId]: e.target.value }))}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {invalid ? <p className="text-sm text-destructive">Revisa los importes ingresados.</p> : null}
        <FormError error={mutation.error} fallback="No se pudo conciliar." />
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <SubmitButton
          pending={mutation.isPending}
          disabled={invalid || allocations.length === 0}
          onClick={() => mutation.mutate()}
        >
          Conciliar
        </SubmitButton>
      </DialogFooter>
    </>
  );
}

export function ReconcilePaymentDialog({ payment, partnerName, onClose, onDone }: {
  payment: AccountingPayment;
  partnerName: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const query = useQuery({
    queryKey: ["treasury-payment-candidates", payment.id],
    queryFn: () => PaymentReconciliationService.candidates(payment.id),
    staleTime: 0,
    gcTime: 0,
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>
            Conciliar {PAYMENT_DIRECTION_LABELS[payment.direction].toLowerCase()} #{payment.id}
          </DialogTitle>
          <DialogDescription>
            {partnerName} · Disponible {paymentMoney(payment.unallocated, payment.currencyCode)}
          </DialogDescription>
        </DialogHeader>
        {query.isLoading ? (
          <LoadingState label="Buscando facturas pendientes…" />
        ) : query.isError ? (
          <ErrorState
            error={query.error}
            fallback="No se pudieron cargar las facturas."
            onRetry={() => void query.refetch()}
          />
        ) : !query.data?.length ? (
          <EmptyState>No hay facturas publicadas pendientes para esta contraparte en {payment.currencyCode}.</EmptyState>
        ) : (
          <AllocationForm payment={payment} candidates={query.data} onClose={onClose} onDone={onDone} />
        )}
      </DialogContent>
    </Dialog>
  );
}
