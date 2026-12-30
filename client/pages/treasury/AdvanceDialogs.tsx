import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
import { AdvanceService } from "../../api/services/treasuryLedgerService";
import { TreasuryService } from "../../api/services/treasuryService";
import { Button } from "../../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import type { CashChannel } from "../../types/cash/session";
import type { AdvanceResponse, CounterpartySide } from "../../types/cash/treasuryLedger";
import { EmptyState, ErrorState, FormError, LoadingState, SubmitButton, moneyLabel, parseAmount } from "../cash/CashUi";
import { formatDay, localIsoDate } from "./CurrencyConversion";
import { CounterpartyField, useCounterparties, useLedgerSettings } from "./LedgerUi";
import { LookupField, OpenSessionHint, useOpenSession } from "./TreasuryUi";

const CURRENCY_LENGTH = 3;
const MONEY_DECIMALS = 2;

export function CreateAdvanceDialog({ companyId, side, onClose, onDone }: {
  companyId: number;
  side: CounterpartySide;
  onClose: () => void;
  onDone: () => void;
}) {
  const settings = useLedgerSettings();
  const counterparties = useCounterparties(companyId, side);
  const [counterpartyId, setCounterpartyId] = useState<number | "">("");
  const [date, setDate] = useState(localIsoDate());
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<string | null>(null);
  const [methodId, setMethodId] = useState<number | "">("");
  const [channel, setChannel] = useState<CashChannel>("BANK");
  const [sourceId, setSourceId] = useState<number | "">("");
  const [reference, setReference] = useState("");
  const [concept, setConcept] = useState("");

  const methodsQuery = useQuery({
    queryKey: ["treasury-payment-methods"],
    queryFn: () => CashSessionService.listPaymentMethods(),
  });
  const registersQuery = useQuery({
    queryKey: ["cash-registers", companyId],
    queryFn: () => CashSessionService.listRegisters(companyId),
  });
  const banksQuery = useQuery({
    queryKey: ["treasury-banks", companyId],
    queryFn: () => TreasuryService.listBankAccounts(companyId),
  });
  const fromCash = channel === "CASH_REGISTER";
  const sessionQuery = useOpenSession(fromCash ? sourceId : "", true);
  const register = fromCash ? registersQuery.data?.find((r) => r.id === sourceId) : undefined;
  const method = methodsQuery.data?.find((m) => m.id === methodId);
  const shownCurrency = register?.currency ?? currency ?? settings.data?.baseCurrency ?? "";
  const parsed = parseAmount(amount);

  const mutation = useMutation({
    mutationFn: () =>
      AdvanceService.create({
        companyId,
        side,
        counterpartyId: Number(counterpartyId),
        advanceDate: date,
        amount: parsed!,
        currency: shownCurrency || null,
        paymentMethodId: Number(methodId),
        bankAccountId: fromCash ? null : Number(sourceId),
        cashSessionId: fromCash ? sessionQuery.data!.id : null,
        reference: reference.trim() || null,
        concept: concept.trim() || null,
      }),
    onSuccess: (created) => {
      toast.success(`Anticipo ${created.number} registrado`);
      onClose();
      onDone();
    },
  });
  const incomplete =
    counterpartyId === "" || !date || !parsed || methodId === "" || sourceId === "" ||
    (fromCash && !sessionQuery.data) || (!!method?.requiresReference && !reference.trim()) ||
    shownCurrency.length !== CURRENCY_LENGTH;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>{side === "CUSTOMER" ? "Nuevo anticipo de cliente" : "Nuevo anticipo a proveedor"}</DialogTitle>
          <DialogDescription>Se registrará el movimiento en caja o banco.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <CounterpartyField
            id="advance-counterparty"
            query={counterparties}
            side={side}
            value={counterpartyId}
            onChange={setCounterpartyId}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="advance-date">Fecha</Label>
              <Input id="advance-date" type="date" max={localIsoDate()} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="advance-channel">{side === "CUSTOMER" ? "Destino de fondos" : "Origen de fondos"}</Label>
              <Select
                value={channel}
                onValueChange={(v) => {
                  setChannel(v as CashChannel);
                  setSourceId("");
                }}
              >
                <SelectTrigger id="advance-channel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BANK">Banco</SelectItem>
                  <SelectItem value="CASH_REGISTER">Caja</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {fromCash ? (
            <>
              <LookupField
                id="advance-register"
                label="Caja"
                query={registersQuery}
                toOption={(r) => ({ value: r.id, label: `${r.code} · ${r.name}`, keywords: r.code })}
                value={sourceId}
                onChange={setSourceId}
                empty="La empresa no tiene cajas."
              />
              <OpenSessionHint query={sessionQuery} />
            </>
          ) : (
            <LookupField
              id="advance-bank"
              label="Cuenta bancaria"
              query={banksQuery}
              toOption={(b) => ({ value: b.id, label: `${b.code} · ${b.name}`, keywords: b.code })}
              value={sourceId}
              onChange={setSourceId}
              empty="La empresa no tiene diarios bancarios."
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="advance-amount">Importe</Label>
              <Input id="advance-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
              {amount.trim() && !parsed ? <p className="text-xs text-destructive">Ingresa un importe mayor que cero.</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="advance-currency">Moneda</Label>
              <Input
                id="advance-currency"
                maxLength={CURRENCY_LENGTH}
                value={shownCurrency}
                disabled={fromCash}
                onChange={(e) => setCurrency(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
              />
            </div>
            <LookupField
              id="advance-method"
              label="Método de pago"
              query={methodsQuery}
              toOption={(m) => ({ value: m.id, label: m.name, keywords: m.code })}
              value={methodId}
              onChange={setMethodId}
              empty="No hay métodos de pago configurados."
            />
            <div className="space-y-2">
              <Label htmlFor="advance-reference">Referencia{method?.requiresReference ? "" : " (opcional)"}</Label>
              <Input id="advance-reference" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="advance-concept">Concepto (opcional)</Label>
            <Input id="advance-concept" value={concept} onChange={(e) => setConcept(e.target.value)} />
          </div>
          <FormError error={mutation.error} fallback="No se pudo registrar el anticipo." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <SubmitButton pending={mutation.isPending} disabled={incomplete} onClick={() => mutation.mutate()}>
            Registrar
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ApplyAdvanceDialog({ advance, onClose, onDone }: {
  advance: AdvanceResponse;
  onClose: () => void;
  onDone: () => void;
}) {
  const [documentId, setDocumentId] = useState<number | "">("");
  const [amount, setAmount] = useState("");
  const targetsQuery = useQuery({
    queryKey: ["treasury-advance-targets", advance.id],
    queryFn: () => AdvanceService.targets(advance.id),
    staleTime: 0,
  });
  const targets = targetsQuery.data ?? [];
  const target = targets.find((t) => t.documentId === documentId);
  const parsed = parseAmount(amount);
  const mutation = useMutation({
    mutationFn: () => AdvanceService.apply(advance.id, Number(documentId), parsed!),
    onSuccess: (done) => {
      toast.success(`Anticipo ${done.number} aplicado`);
      onClose();
      onDone();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Aplicar anticipo {advance.number}</DialogTitle>
          <DialogDescription>
            {advance.counterpartyName} · Disponible {moneyLabel(advance.available)}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {targetsQuery.isLoading ? (
            <LoadingState label="Buscando documentos pendientes…" />
          ) : targetsQuery.isError ? (
            <ErrorState
              error={targetsQuery.error}
              fallback="No se pudieron cargar los documentos."
              onRetry={() => void targetsQuery.refetch()}
            />
          ) : targets.length === 0 ? (
            <EmptyState>No hay documentos pendientes en {advance.amount.currency}.</EmptyState>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="advance-target">Documento</Label>
                <SearchableDropdown<number>
                  id="advance-target"
                  options={targets.map((t) => ({
                    value: t.documentId,
                    label: `${t.documentNumber} · ${moneyLabel(t.balance)}`,
                  }))}
                  value={documentId}
                  onValueChange={(value) => {
                    setDocumentId(value);
                    const next = targets.find((t) => t.documentId === value);
                    setAmount(next ? Number(next.suggested.amount).toFixed(MONEY_DECIMALS) : "");
                  }}
                  placeholder="Seleccionar…"
                  searchPlaceholder="Número de documento"
                  emptyText="Sin coincidencias."
                />
                {target ? (
                  <p className="text-xs text-muted-foreground">
                    Emitido el {formatDay(target.issueDate)} · Vence el {formatDay(target.dueDate)}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="advance-apply-amount">Importe a aplicar ({advance.amount.currency})</Label>
                <Input
                  id="advance-apply-amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </>
          )}
          <FormError error={mutation.error} fallback="No se pudo aplicar el anticipo." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            disabled={documentId === "" || !parsed}
            onClick={() => mutation.mutate()}
          >
            Aplicar
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
