import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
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
import type { TransferDirection } from "../../types/cash/treasury";
import { ErrorState, FormError, LoadingState, SubmitButton, parseAmount } from "../cash/CashUi";
import { LookupField, OpenSessionHint, useOpenSession } from "./TreasuryUi";

export function CashBankTransferDialog({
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
  const [direction, setDirection] = useState<TransferDirection | "">("");
  const [registerId, setRegisterId] = useState<number | "">("");
  const [bankId, setBankId] = useState<number | "">("");
  const [amount, setAmount] = useState("");
  const [concept, setConcept] = useState("");

  const directionsQuery = useQuery({
    queryKey: ["treasury-directions"],
    queryFn: () => TreasuryService.listDirections(),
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
  const sessionQuery = useOpenSession(registerId, open);
  const register = registersQuery.data?.find((r) => r.id === registerId);
  const parsed = parseAmount(amount);

  const mutation = useMutation({
    mutationFn: () =>
      TreasuryService.createTransfer({
        companyId,
        direction: direction as TransferDirection,
        cashRegisterId: Number(registerId),
        cashSessionId: sessionQuery.data!.id,
        bankAccountId: Number(bankId),
        amount: parsed!,
        currency: register!.currency,
        concept: concept.trim(),
      }),
    onSuccess: (created) => {
      toast.success(`Transferencia #${created.id} creada en borrador`);
      onOpenChange(false);
      onDone();
    },
  });
  const { reset } = mutation;
  useEffect(() => {
    if (!open) return;
    setDirection("");
    setRegisterId("");
    setBankId("");
    setAmount("");
    setConcept("");
    reset();
  }, [open, reset]);

  const incomplete =
    direction === "" || !register || !sessionQuery.data || bankId === "" || !parsed || !concept.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Nueva transferencia</DialogTitle>
          <DialogDescription>Se crea en borrador y mueve fondos al publicarla.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="transfer-direction">Sentido</Label>
            {directionsQuery.isLoading ? (
              <LoadingState label="Cargando sentidos…" />
            ) : directionsQuery.isError ? (
              <ErrorState
                error={directionsQuery.error}
                fallback="No se pudieron cargar los sentidos."
                onRetry={() => void directionsQuery.refetch()}
              />
            ) : (
              <Select value={direction} onValueChange={(v) => setDirection(v as TransferDirection)}>
                <SelectTrigger id="transfer-direction">
                  <SelectValue placeholder="Seleccionar…" />
                </SelectTrigger>
                <SelectContent>
                  {(directionsQuery.data ?? []).map((d) => (
                    <SelectItem key={d.code} value={d.code}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <LookupField
            id="transfer-register"
            label="Caja"
            query={registersQuery}
            toOption={(r) => ({ value: r.id, label: `${r.code} · ${r.name}`, keywords: r.code })}
            value={registerId}
            onChange={setRegisterId}
            empty="La empresa no tiene cajas."
          />
          <OpenSessionHint query={sessionQuery} />
          <LookupField
            id="transfer-bank"
            label="Cuenta bancaria"
            query={banksQuery}
            toOption={(b) => ({ value: b.id, label: `${b.code} · ${b.name}`, keywords: b.code })}
            value={bankId}
            onChange={setBankId}
            empty="La empresa no tiene diarios bancarios."
          />
          <div className="space-y-2">
            <Label htmlFor="transfer-amount">Monto{register ? ` (${register.currency})` : ""}</Label>
            <Input
              id="transfer-amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            {amount.trim() && !parsed ? (
              <p className="text-xs text-destructive">Ingresa un monto mayor que cero con hasta dos decimales.</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="transfer-concept">Concepto</Label>
            <Input id="transfer-concept" value={concept} onChange={(e) => setConcept(e.target.value)} />
          </div>
          <FormError error={mutation.error} fallback="No se pudo crear la transferencia." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton pending={mutation.isPending} disabled={incomplete} onClick={() => mutation.mutate()}>
            Crear borrador
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
