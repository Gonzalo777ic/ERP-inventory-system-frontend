import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { VendorBillService } from "@/api/services/vendorBillService";
import { FormErrorSummary, toFieldErrors } from "@/components/FormErrorSummary";
import { PaymentMethodSelect, useRequiresReference } from "@/components/PaymentMethodSelect";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import type { ApiFieldError } from "@/lib/apiError";
import type { VendorBill } from "@/types/inventory/procurementDocuments";
import { FormActions, FormField } from "./DocumentScreen";

export function VendorBillPaymentForm({ bill, onClose }: { bill: VendorBill; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [paymentMethodId, setPaymentMethodId] = useState<number | "">("");
  const [reference, setReference] = useState("");
  const [errors, setErrors] = useState<ApiFieldError[]>([]);
  const requiresReference = useRequiresReference(paymentMethodId);

  const mutation = useMutation({
    mutationFn: () =>
      VendorBillService.pay(bill.id, { paymentMethodId: Number(paymentMethodId), reference: reference.trim() || null }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["vendor-bills"] });
      toast.success("Factura marcada como pagada.");
      onClose();
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = toFieldErrors({
      paymentMethodId: paymentMethodId === "" ? "Selecciona un método de pago." : undefined,
      reference: requiresReference && !reference.trim() ? "Este método de pago exige referencia." : undefined,
    });
    setErrors(next);
    if (next.length === 0 && !mutation.isPending) mutation.mutate();
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <FormErrorSummary errors={errors} submitError={mutation.error} fallback="No se pudo registrar el pago." />
      <PaymentMethodSelect id="bill-payment-method" value={paymentMethodId} onChange={setPaymentMethodId} disabled={mutation.isPending} />
      <FormField id="bill-reference" label={requiresReference ? "Referencia *" : "Referencia (opcional)"}>
        <Input id="bill-reference" value={reference} onChange={(e) => setReference(e.target.value)} />
      </FormField>
      <FormActions pending={mutation.isPending} submitLabel="Registrar pago" onCancel={onClose} />
    </form>
  );
}
