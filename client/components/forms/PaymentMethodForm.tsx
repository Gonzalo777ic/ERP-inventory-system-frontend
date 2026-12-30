import { DraftFormGuard, toFieldErrors } from "@/components/FormErrorSummary";
import type { ApiFieldError } from "@/lib/apiError";
import { confirmDiscardChanges } from "@/hooks/useUnsavedChanges";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { PaymentMethodService } from "../../api/services/paymentMethodService";
import {
  ErrorState,
  LoadingState,
  SubmitButton,
} from "../../pages/cash/CashUi";
import type { PaymentMethodKind, TreasuryPaymentMethod } from "../../types/cash/session";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

export default function PaymentMethodForm({
  initialData,
  onClose,
  onSuccess,
}: {
  initialData: TreasuryPaymentMethod | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [code, setCode] = useState(initialData?.code ?? "");
  const [name, setName] = useState(initialData?.name ?? "");
  const [kind, setKind] = useState<PaymentMethodKind | "">(initialData?.kind ?? "");
  const [requiresReference, setRequiresReference] = useState(initialData?.requiresReference ?? false);
  const [errors, setErrors] = useState<ApiFieldError[]>([]);
  const kindsQuery = useQuery({
    queryKey: ["treasury-payment-method-kinds"],
    queryFn: () => PaymentMethodService.listKinds(),
  });
  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        code: code.trim() || null,
        name: name.trim(),
        kind: kind as PaymentMethodKind,
        requiresReference,
      };
      return initialData ? PaymentMethodService.update(initialData.id, payload) : PaymentMethodService.create(payload);
    },
    onSuccess: (saved) => {
      toast.success(`Método de pago ${saved.name} guardado`);
      onSuccess();
      onClose();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>{initialData ? `Editar ${initialData.name}` : "Nuevo método de pago"}</DialogTitle>
          <DialogDescription>Disponible en caja, POS, cobranza y pagos a proveedores.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2" data-form-root>
          <DraftFormGuard
            draft={{ code, name, kind, requiresReference }}
            errors={errors}
            submitError={mutation.error}
            fallback="No se pudo guardar el método de pago."
            fieldIds={{ requiresReference: "method-reference" }}
          />
          <div className="space-y-2">
            <Label htmlFor="method-name">Nombre</Label>
            <Input id="method-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="method-code">Código{initialData ? "" : " (opcional)"}</Label>
            <Input
              id="method-code"
              value={code}
              placeholder="Se genera desde el nombre"
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="method-kind">Tipo</Label>
            {kindsQuery.isLoading ? (
              <LoadingState label="Cargando tipos…" />
            ) : kindsQuery.isError ? (
              <ErrorState
                error={kindsQuery.error}
                fallback="No se pudieron cargar los tipos."
                onRetry={() => void kindsQuery.refetch()}
              />
            ) : (
              <Select value={kind} onValueChange={(value) => setKind(value as PaymentMethodKind)}>
                <SelectTrigger id="method-kind">
                  <SelectValue placeholder="Seleccionar…" />
                </SelectTrigger>
                <SelectContent>
                  {(kindsQuery.data ?? []).map((item) => (
                    <SelectItem key={item.code} value={item.code}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="method-reference"
              checked={requiresReference}
              onCheckedChange={(checked) => setRequiresReference(checked === true)}
            />
            <Label htmlFor="method-reference">Exige referencia de la operación</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => void confirmDiscardChanges().then((ok) => ok && onClose())}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            onClick={() => {
              const next = toFieldErrors({
                name: name.trim() ? undefined : "Ingresa el nombre.",
                kind: kind ? undefined : "Selecciona el tipo.",
              });
              setErrors(next);
              if (next.length === 0) mutation.mutate();
            }}
          >
            Guardar
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
