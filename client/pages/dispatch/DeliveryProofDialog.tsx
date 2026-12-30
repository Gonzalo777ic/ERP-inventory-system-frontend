import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  DispatchGuideService,
  dispatchErrorMessage,
  dispatchQueryKeys,
} from "@/api/services/dispatchGuideService";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import { Textarea } from "@/components/ui/textarea";
import type { DeliveryProofPayload, DeliveryProofPolicy, DispatchGuide } from "@/types/dispatch";
import { assigneeLabel, documentLabel } from "./dispatchDisplay";

type DeliveryProofDialogProps = {
  guide: DispatchGuide | null;
  onClose: () => void;
};

type FieldErrors = Partial<Record<"receiverName" | "failureReason" | "observations", string>>;

const FIELD_IDS: Record<keyof FieldErrors, string> = {
  failureReason: "proof-failure-reason",
  receiverName: "proof-receiver",
  observations: "proof-observations",
};

export function DeliveryProofDialog({ guide, onClose }: DeliveryProofDialogProps) {
  const queryClient = useQueryClient();

  const policyQuery = useQuery({
    queryKey: dispatchQueryKeys.deliveryProofPolicy(),
    queryFn: () => DispatchGuideService.deliveryProofPolicy(),
    enabled: guide != null,
  });

  const record = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: DeliveryProofPayload }) =>
      DispatchGuideService.recordDeliveryProof(id, payload),
    onSuccess: (saved) => {
      toast.success(`Constancia registrada: ${saved.deliveryOutcomeLabel ?? "entrega"}.`);
      queryClient.invalidateQueries({ queryKey: dispatchQueryKeys.all });
      onClose();
    },
  });

  const close = () => {
    if (record.isPending) return;
    record.reset();
    onClose();
  };

  return (
    <Dialog open={guide != null} onOpenChange={(next) => { if (!next) close(); }}>
      <DialogContent className="max-w-lg rounded-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Constancia de entrega</DialogTitle>
          <DialogDescription>
            {guide
              ? `${documentLabel(guide)} · ${guide.recipientName} · ${assigneeLabel(guide)}`
              : "Seleccione una guía con delivery asignado."}
          </DialogDescription>
        </DialogHeader>
        {policyQuery.isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">Cargando formulario…</span>
          </div>
        ) : policyQuery.isError || !policyQuery.data ? (
          <div className="space-y-3 py-6 text-center">
            <p className="text-sm text-destructive">
              {dispatchErrorMessage(policyQuery.error, "No se pudo cargar el formulario de constancia.")}
            </p>
            <Button type="button" variant="outline" onClick={() => policyQuery.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : policyQuery.data.outcomes.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">No hay resultados de entrega disponibles.</p>
        ) : guide ? (
          <DeliveryProofForm
            key={guide.id}
            policy={policyQuery.data}
            pending={record.isPending}
            serverError={record.isError ? dispatchErrorMessage(record.error, "No se pudo registrar la constancia.") : null}
            onCancel={close}
            onSubmit={(payload) => record.mutate({ id: guide.id, payload })}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

type DeliveryProofFormProps = {
  policy: DeliveryProofPolicy;
  pending: boolean;
  serverError: string | null;
  onCancel: () => void;
  onSubmit: (payload: DeliveryProofPayload) => void;
};

function DeliveryProofForm({ policy, pending, serverError, onCancel, onSubmit }: DeliveryProofFormProps) {
  const [outcomeKey, setOutcomeKey] = useState(policy.outcomes[0].key);
  const [receiverName, setReceiverName] = useState("");
  const [failureReason, setFailureReason] = useState("");
  const [observations, setObservations] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  const outcome = policy.outcomes.find((item) => item.key === outcomeKey) ?? policy.outcomes[0];
  const reason = outcome.requiresFailureReason
    ? policy.failureReasons.find((item) => item.key === failureReason)
    : undefined;
  const observationsRequired = reason?.requiresObservations ?? false;

  const reasonOptions: SearchableOption<string>[] = policy.failureReasons.map((item) => ({
    value: item.key,
    label: item.label,
  }));

  const clearError = (field: keyof FieldErrors) => setErrors((current) => ({ ...current, [field]: undefined }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const next: FieldErrors = {};
    if (outcome.requiresFailureReason && !reason) {
      next.failureReason = "Seleccione el motivo de la entrega fallida.";
    }
    if (outcome.requiresReceiver && !receiverName.trim()) {
      next.receiverName = "Indique quién recibió la mercadería.";
    }
    if (observationsRequired && !observations.trim()) {
      next.observations = "Describa el motivo en las observaciones.";
    }
    setErrors(next);
    const firstInvalid = (Object.keys(FIELD_IDS) as (keyof FieldErrors)[]).find((field) => next[field]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }
    onSubmit({
      outcome: outcome.key,
      receiverName: receiverName.trim() || null,
      observations: observations.trim() || null,
      failureReason: reason?.key ?? null,
    });
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <div className="space-y-2">
        <Label id="proof-outcome-label">Resultado</Label>
        <RadioGroup
          aria-labelledby="proof-outcome-label"
          value={outcome.key}
          onValueChange={(value) => {
            setOutcomeKey(value);
            setErrors({});
          }}
          disabled={pending}
        >
          {policy.outcomes.map((item) => (
            <div key={item.key} className="flex items-center gap-3">
              <RadioGroupItem id={`proof-outcome-${item.key}`} value={item.key} />
              <Label htmlFor={`proof-outcome-${item.key}`} className="font-normal">
                {item.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {outcome.requiresFailureReason ? (
        <div className="space-y-2">
          <Label htmlFor={FIELD_IDS.failureReason}>Motivo de entrega fallida</Label>
          <SearchableDropdown
            id={FIELD_IDS.failureReason}
            options={reasonOptions}
            value={failureReason}
            onValueChange={(value) => {
              setFailureReason(value);
              clearError("failureReason");
              clearError("observations");
            }}
            placeholder="Seleccione un motivo"
            searchPlaceholder="Buscar motivo"
            emptyText="No hay motivos que coincidan."
            disabled={pending}
            className={errors.failureReason ? "border-destructive" : undefined}
          />
          <FieldError id={FIELD_IDS.failureReason} message={errors.failureReason} />
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor={FIELD_IDS.receiverName}>
          {outcome.requiresReceiver ? "Recibido por" : "Persona contactada (opcional)"}
        </Label>
        <Input
          id={FIELD_IDS.receiverName}
          value={receiverName}
          maxLength={policy.receiverNameMaxLength}
          placeholder="Nombre y apellido"
          autoComplete="off"
          required={outcome.requiresReceiver}
          aria-invalid={Boolean(errors.receiverName)}
          aria-describedby={errors.receiverName ? `${FIELD_IDS.receiverName}-error` : undefined}
          className={errors.receiverName ? "border-destructive" : undefined}
          onChange={(event) => {
            setReceiverName(event.target.value);
            clearError("receiverName");
          }}
          disabled={pending}
        />
        <FieldError id={FIELD_IDS.receiverName} message={errors.receiverName} />
      </div>

      <div className="space-y-2">
        <Label htmlFor={FIELD_IDS.observations}>
          {observationsRequired ? "Observaciones" : "Observaciones (opcional)"}
        </Label>
        <Textarea
          id={FIELD_IDS.observations}
          value={observations}
          maxLength={policy.observationsMaxLength}
          placeholder="Estado de la mercadería u otra incidencia"
          required={observationsRequired}
          aria-invalid={Boolean(errors.observations)}
          aria-describedby={errors.observations ? `${FIELD_IDS.observations}-error` : undefined}
          className={errors.observations ? "border-destructive" : undefined}
          onChange={(event) => {
            setObservations(event.target.value);
            clearError("observations");
          }}
          disabled={pending}
        />
        <FieldError id={FIELD_IDS.observations} message={errors.observations} />
      </div>

      <p className="text-sm text-muted-foreground">
        {outcome.closesDelivery
          ? "La constancia cierra el delivery de esta guía y ya no se podrá reasignar."
          : "El intento queda en el historial y podrá registrar otro más adelante."}
      </p>

      {serverError ? (
        <p role="alert" className="text-sm text-destructive">{serverError}</p>
      ) : null}

      <DialogFooter className="gap-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Registrar constancia
        </Button>
      </DialogFooter>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${id}-error`} role="alert" className="flex items-center gap-2 text-sm text-destructive">
      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
      {message}
    </p>
  );
}
