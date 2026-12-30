import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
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
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Textarea } from "../../components/ui/textarea";
import {
  CASH_MOVEMENT_TYPE_LABELS,
  MANUAL_CASH_MOVEMENT_TYPES,
  type CashRegisterResponse,
  type CashSessionResponse,
  type ManualCashMovementType,
} from "../../types/cash/session";
import {
  EmptyState,
  ErrorState,
  FormError,
  LoadingState,
  SubmitButton,
  moneyLabel,
  parseAmount,
} from "./CashUi";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function AmountField({
  id,
  label,
  currency,
  value,
  onChange,
}: {
  id: string;
  label: string;
  currency: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const invalid = value.trim() !== "" && parseAmount(value) === null;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label} ({currency})
      </Label>
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode="decimal"
        aria-invalid={invalid}
      />
      {invalid ? (
        <p className="text-xs text-destructive">Ingresa un monto válido con hasta dos decimales.</p>
      ) : null}
    </div>
  );
}

export function OpenCashSessionDialog({
  open,
  onOpenChange,
  register,
  onDone,
}: DialogProps & { register: CashRegisterResponse; onDone: (session: CashSessionResponse) => void }) {
  const [amount, setAmount] = useState("");
  const mutation = useMutation({
    mutationFn: () =>
      CashSessionService.openSession({
        cashRegisterId: register.id,
        openingAmount: parseAmount(amount)!,
        currency: register.currency,
      }),
    onSuccess: (session) => {
      toast.success(`Sesión #${session.id} abierta en ${register.code}`);
      onOpenChange(false);
      onDone(session);
    },
  });
  const { reset } = mutation;
  useEffect(() => {
    if (open) {
      setAmount("");
      reset();
    }
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Abrir sesión de caja</DialogTitle>
          <DialogDescription>
            {register.code} · {register.name}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <AmountField
            id="opening-amount"
            label="Fondo de apertura"
            currency={register.currency}
            value={amount}
            onChange={setAmount}
          />
          <FormError error={mutation.error} fallback="No se pudo abrir la caja." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            disabled={parseAmount(amount) === null}
            onClick={() => mutation.mutate()}
          >
            Abrir sesión
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RegisterCashMovementDialog({
  open,
  onOpenChange,
  session,
  onDone,
}: DialogProps & { session: CashSessionResponse; onDone: () => void }) {
  const [type, setType] = useState<ManualCashMovementType>("INCOME");
  const [concept, setConcept] = useState("");
  const [methodId, setMethodId] = useState<number | "">("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const currency = session.openingCash.currency;

  const methodsQuery = useQuery({
    queryKey: ["treasury-payment-methods"],
    queryFn: () => CashSessionService.listPaymentMethods(),
    enabled: open,
  });
  const methods = methodsQuery.data ?? [];
  const method = methods.find((m) => m.id === methodId);
  const parsed = parseAmount(amount);
  const missingReference = Boolean(method?.requiresReference) && !reference.trim();

  const mutation = useMutation({
    mutationFn: () =>
      CashSessionService.registerMovement({
        type,
        amount: parsed!,
        currency,
        channel: "CASH_REGISTER",
        paymentMethodId: methodId === "" ? null : methodId,
        cashRegisterId: session.cashRegisterId,
        cashSessionId: session.id,
        bankAccountId: null,
        concept: concept.trim(),
        externalReference: reference.trim() || null,
      }),
    onSuccess: () => {
      toast.success("Movimiento registrado");
      onOpenChange(false);
      onDone();
    },
  });
  const { reset } = mutation;
  useEffect(() => {
    if (open) {
      setType("INCOME");
      setConcept("");
      setMethodId("");
      setAmount("");
      setReference("");
      reset();
    }
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Registrar movimiento</DialogTitle>
          <DialogDescription>Sesión #{session.id}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="move-type">Tipo</Label>
            <Select value={type} onValueChange={(v) => setType(v as ManualCashMovementType)}>
              <SelectTrigger id="move-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MANUAL_CASH_MOVEMENT_TYPES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {CASH_MOVEMENT_TYPE_LABELS[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="move-concept">Concepto</Label>
            <Input id="move-concept" value={concept} onChange={(e) => setConcept(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="move-method">Método de pago (opcional)</Label>
            {methodsQuery.isLoading ? (
              <LoadingState label="Cargando métodos de pago…" />
            ) : methodsQuery.isError ? (
              <ErrorState
                error={methodsQuery.error}
                fallback="No se pudieron cargar los métodos de pago."
                onRetry={() => void methodsQuery.refetch()}
              />
            ) : methods.length === 0 ? (
              <EmptyState>No hay métodos de pago configurados.</EmptyState>
            ) : (
              <SearchableDropdown<number>
                id="move-method"
                clearable
                options={methods.map((m) => ({ value: m.id, label: m.name, keywords: m.code }))}
                value={methodId}
                onValueChange={setMethodId}
                placeholder="Seleccionar método…"
                searchPlaceholder="Nombre o código"
                emptyText="No hay métodos que coincidan."
              />
            )}
          </div>
          <AmountField
            id="move-amount"
            label="Monto"
            currency={currency}
            value={amount}
            onChange={setAmount}
          />
          <div className="space-y-2">
            <Label htmlFor="move-ref">
              Referencia{method?.requiresReference ? "" : " (opcional)"}
            </Label>
            <Input id="move-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
            {missingReference ? (
              <p className="text-xs text-muted-foreground">Este método de pago exige una referencia.</p>
            ) : null}
          </div>
          <FormError error={mutation.error} fallback="No se pudo registrar el movimiento." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            disabled={!concept.trim() || parsed === null || parsed <= 0 || missingReference}
            onClick={() => mutation.mutate()}
          >
            Registrar
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CloseCashSessionDialog({
  open,
  onOpenChange,
  session,
  onDone,
}: DialogProps & { session: CashSessionResponse; onDone: () => void }) {
  const [counted, setCounted] = useState("");
  const [note, setNote] = useState("");
  const currency = session.openingCash.currency;
  const mutation = useMutation({
    mutationFn: () =>
      CashSessionService.closeSession(session.id, {
        countedAmount: parseAmount(counted)!,
        currency,
        differenceNote: note.trim() || null,
      }),
    onSuccess: (closed) => {
      toast.success(`Caja cerrada. Diferencia ${moneyLabel(closed.difference)}`);
      onOpenChange(false);
      onDone();
    },
  });
  const { reset } = mutation;
  useEffect(() => {
    if (open) {
      setCounted("");
      setNote("");
      reset();
    }
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Cerrar sesión / arqueo</DialogTitle>
          <DialogDescription>
            Efectivo esperado:{" "}
            <span className="font-bold text-foreground tabular-nums">{moneyLabel(session.expectedCash)}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <AmountField
            id="counted-cash"
            label="Efectivo contado"
            currency={currency}
            value={counted}
            onChange={setCounted}
          />
          <div className="space-y-2">
            <Label htmlFor="difference-note">Nota de diferencia</Label>
            <Textarea id="difference-note" value={note} onChange={(e) => setNote(e.target.value)} />
            <p className="text-xs text-muted-foreground">Obligatoria si el arqueo tiene diferencia.</p>
          </div>
          <FormError error={mutation.error} fallback="No se pudo cerrar la caja." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            disabled={parseAmount(counted) === null}
            onClick={() => mutation.mutate()}
          >
            Cerrar caja
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
