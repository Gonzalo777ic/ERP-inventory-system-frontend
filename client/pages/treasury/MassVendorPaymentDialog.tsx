import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
import { TreasuryService } from "../../api/services/treasuryService";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import type { CashChannel } from "../../types/cash/session";
import { FormError, SubmitButton, moneyLabel, parseAmount } from "../cash/CashUi";
import { LookupField, OpenSessionHint, useOpenSession } from "./TreasuryUi";

type LineDraft = {
  key: number;
  partnerId: number | "";
  payableId: number | "";
  amount: string;
  concept: string;
};

const MONEY_DECIMALS = 2;
const emptyLine = (key: number): LineDraft => ({ key, partnerId: "", payableId: "", amount: "", concept: "" });

export function MassVendorPaymentDialog({
  open,
  onOpenChange,
  companyId,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: number;
  onDone: () => void;
}) {
  const [reference, setReference] = useState("");
  const [concept, setConcept] = useState("");
  const [methodId, setMethodId] = useState<number | "">("");
  const [channel, setChannel] = useState<CashChannel>("BANK");
  const [sourceId, setSourceId] = useState<number | "">("");
  const [lines, setLines] = useState<LineDraft[]>([emptyLine(0)]);

  const methodsQuery = useQuery({
    queryKey: ["treasury-payment-methods"],
    queryFn: () => CashSessionService.listPaymentMethods(),
    enabled: open,
  });
  const registersQuery = useQuery({
    queryKey: ["cash-registers", companyId],
    queryFn: () => CashSessionService.listRegisters(companyId),
    enabled: open,
  });
  const banksQuery = useQuery({
    queryKey: ["treasury-banks", companyId],
    queryFn: () => TreasuryService.listBankAccounts(companyId),
    enabled: open,
  });
  const suppliersQuery = useQuery({
    queryKey: ["treasury-suppliers"],
    queryFn: () => TreasuryService.listSuppliers(),
    enabled: open,
  });
  const payablesQuery = useQuery({
    queryKey: ["treasury-payables", companyId],
    queryFn: () => TreasuryService.listPayables(companyId),
    enabled: open,
  });

  const fromCash = channel === "CASH_REGISTER";
  const sessionQuery = useOpenSession(fromCash ? sourceId : "", open);
  const register = fromCash ? registersQuery.data?.find((r) => r.id === sourceId) : undefined;
  const payables = payablesQuery.data ?? [];
  const linkedCurrency = lines
    .map((line) => payables.find((p) => p.id === line.payableId)?.currencyCode)
    .find(Boolean);
  const currency = register?.currency ?? linkedCurrency ?? null;

  const updateLine = (key: number, patch: Partial<LineDraft>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const mutation = useMutation({
    mutationFn: () =>
      TreasuryService.createPayment({
        companyId,
        reference: reference.trim() || null,
        paymentMethodId: Number(methodId),
        bankAccountId: fromCash ? null : Number(sourceId),
        cashRegisterId: fromCash ? Number(sourceId) : null,
        cashSessionId: fromCash ? sessionQuery.data!.id : null,
        currency,
        concept: concept.trim() || null,
        lines: lines.map((line) => ({
          partnerId: Number(line.partnerId),
          payableDocumentId: line.payableId === "" ? null : line.payableId,
          amount: parseAmount(line.amount)!,
          currency: payables.find((p) => p.id === line.payableId)?.currencyCode ?? currency,
          concept: line.concept.trim() || null,
        })),
      }),
    onSuccess: (created) => {
      toast.success(`Lote ${created.reference} creado por ${moneyLabel(created.total)}`);
      onOpenChange(false);
      onDone();
    },
  });
  const { reset } = mutation;
  useEffect(() => {
    if (!open) return;
    setReference("");
    setConcept("");
    setMethodId("");
    setChannel("BANK");
    setSourceId("");
    setLines([emptyLine(0)]);
    reset();
  }, [open, reset]);

  const incomplete =
    methodId === "" ||
    sourceId === "" ||
    (fromCash && !sessionQuery.data) ||
    lines.some((line) => line.partnerId === "" || !parseAmount(line.amount));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Nuevo lote de pagos</DialogTitle>
          <DialogDescription>El total del lote lo calcula el servicio al guardarlo.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="batch-reference">Referencia (opcional)</Label>
              <Input id="batch-reference" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="batch-concept">Concepto (opcional)</Label>
              <Input id="batch-concept" value={concept} onChange={(e) => setConcept(e.target.value)} />
            </div>
            <LookupField
              id="batch-method"
              label="Método de pago"
              query={methodsQuery}
              toOption={(m) => ({ value: m.id, label: m.name, keywords: m.code })}
              value={methodId}
              onChange={setMethodId}
              empty="No hay métodos de pago configurados."
            />
            <div className="space-y-2">
              <Label htmlFor="batch-channel">Origen de fondos</Label>
              <Select
                value={channel}
                onValueChange={(v) => {
                  setChannel(v as CashChannel);
                  setSourceId("");
                }}
              >
                <SelectTrigger id="batch-channel">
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
                id="batch-register"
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
              id="batch-bank"
              label="Cuenta bancaria"
              query={banksQuery}
              toOption={(b) => ({ value: b.id, label: `${b.code} · ${b.name}`, keywords: b.code })}
              value={sourceId}
              onChange={setSourceId}
              empty="La empresa no tiene diarios bancarios."
            />
          )}

          <div className="space-y-3">
            {lines.map((line, index) => (
              <div key={line.key} role="group" aria-label={`Pago ${index + 1}`} className="space-y-3 rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Pago {index + 1}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Quitar pago ${index + 1}`}
                    disabled={lines.length === 1}
                    onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <LookupField
                    id={`line-supplier-${line.key}`}
                    label="Proveedor"
                    query={suppliersQuery}
                    toOption={(s) => ({
                      value: s.id,
                      label: s.tradeName || s.name,
                      keywords: `${s.name} ${s.documentNumber ?? ""}`,
                    })}
                    value={line.partnerId}
                    onChange={(partnerId) => updateLine(line.key, { partnerId, payableId: "" })}
                    empty="No hay proveedores registrados."
                  />
                  {line.partnerId !== "" ? (
                    <LookupField
                      id={`line-payable-${line.key}`}
                      label="Cuenta por pagar (opcional)"
                      query={payablesQuery}
                      clearable
                      filter={(p) =>
                        p.partnerId === line.partnerId &&
                        p.status === "ACTIVE" &&
                        (!register || p.currencyCode === register.currency)
                      }
                      toOption={(p) => ({
                        value: p.id,
                        label: `${p.documentNumber ?? `#${p.id}`} · ${moneyLabel({ amount: p.balance, currency: p.currencyCode })}`,
                      })}
                      value={line.payableId}
                      onChange={(payableId) => {
                        const payable = payables.find((p) => p.id === payableId);
                        updateLine(line.key, {
                          payableId,
                          amount: payable ? Number(payable.balance).toFixed(MONEY_DECIMALS) : line.amount,
                        });
                      }}
                      empty="El proveedor no tiene cuentas por pagar activas."
                    />
                  ) : null}
                  <div className="space-y-2">
                    <Label htmlFor={`line-amount-${line.key}`}>Monto{currency ? ` (${currency})` : ""}</Label>
                    <Input
                      id={`line-amount-${line.key}`}
                      inputMode="decimal"
                      value={line.amount}
                      onChange={(e) => updateLine(line.key, { amount: e.target.value })}
                    />
                    {line.amount.trim() && !parseAmount(line.amount) ? (
                      <p className="text-xs text-destructive">Ingresa un monto mayor que cero.</p>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`line-concept-${line.key}`}>Concepto (opcional)</Label>
                    <Input
                      id={`line-concept-${line.key}`}
                      value={line.concept}
                      onChange={(e) => updateLine(line.key, { concept: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() => setLines((prev) => [...prev, emptyLine(Math.max(...prev.map((l) => l.key)) + 1)])}
            >
              <Plus className="h-5 w-5" />
              Agregar pago
            </Button>
          </div>
          <FormError error={mutation.error} fallback="No se pudo crear el lote." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton pending={mutation.isPending} disabled={incomplete} onClick={() => mutation.mutate()}>
            Crear lote
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
