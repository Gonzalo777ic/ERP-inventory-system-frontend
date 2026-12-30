import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Wallet } from "lucide-react";
import { AccountingService } from "@/api/services/accountingService";
import { FormErrorSummary, toFieldErrors } from "@/components/FormErrorSummary";
import { PaymentMethodSelect, useRequiresReference } from "@/components/PaymentMethodSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import type { ApiFieldError } from "@/lib/apiError";
import type { LedgerDocument } from "@/types/accounting";
import { todayIso } from "./useLedger";

const AMOUNT_STEP = "0.01";

export function canPayPayable(doc: LedgerDocument): boolean {
  return doc.status !== "PAID" && doc.status !== "CANCELLED" && doc.balance > 0;
}

export function PayablePaymentForm({ doc, onPaid }: { doc: LedgerDocument; onPaid: () => void }) {
  const queryClient = useQueryClient();
  const [paymentDate, setPaymentDate] = useState(todayIso);
  const [amount, setAmount] = useState(String(doc.balance));
  const [reference, setReference] = useState("");
  const [paymentMethodId, setPaymentMethodId] = useState<number | "">("");
  const [errors, setErrors] = useState<ApiFieldError[]>([]);
  const requiresReference = useRequiresReference(paymentMethodId);

  const mutation = useMutation({
    mutationFn: () =>
      AccountingService.payAccountsPayable(doc.id, {
        paymentDate,
        amount: Number(amount),
        referenceNumber: reference.trim() || null,
        paymentMethodId: Number(paymentMethodId),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["accounting-ap"] });
      void queryClient.invalidateQueries({ queryKey: ["treasury-payables"] });
      toast.success(`Pago registrado en ${doc.number}.`);
      onPaid();
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    const next = toFieldErrors({
      paymentDate: paymentDate ? undefined : "Indica la fecha de pago.",
      amount: value > 0 && value <= doc.balance ? undefined : "Ingresa un importe mayor que cero y hasta el saldo.",
      paymentMethodId: paymentMethodId === "" ? "Selecciona un método de pago." : undefined,
      referenceNumber: requiresReference && !reference.trim() ? "Este método de pago exige referencia." : undefined,
    });
    setErrors(next);
    if (next.length === 0 && !mutation.isPending) mutation.mutate();
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-border p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Wallet className="h-4 w-4" aria-hidden /> Registrar pago
      </h3>
      <FormErrorSummary errors={errors} submitError={mutation.error} fallback="No se pudo registrar el pago." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="payable-paymentDate">Fecha</Label>
          <Input id="payable-paymentDate" type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="payable-amount">Importe ({doc.currency})</Label>
          <Input
            id="payable-amount"
            type="number"
            min={AMOUNT_STEP}
            step={AMOUNT_STEP}
            max={doc.balance}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <PaymentMethodSelect id="payable-method" value={paymentMethodId} onChange={setPaymentMethodId} disabled={mutation.isPending} />
        <div className="space-y-2">
          <Label htmlFor="payable-referenceNumber">Referencia{requiresReference ? " *" : ""}</Label>
          <Input id="payable-referenceNumber" value={reference} onChange={(e) => setReference(e.target.value)} />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          Registrar pago
        </Button>
      </div>
    </form>
  );
}
