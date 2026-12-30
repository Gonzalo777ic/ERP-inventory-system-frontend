import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { CrmLeadService, crmLeadQueryKeys } from "../../api/services/crmLeadService";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import type { CrmLeadView, CrmLeadWriteRequest } from "../../types/crm";
import {
  CRM_FIELD_LIMITS,
  CrmField,
  CrmFormDialog,
  CrmPartnerSelect,
  optionalText,
} from "./CrmUi";

type Props = {
  lead?: CrmLeadView;
  onClose: () => void;
};

export function CrmLeadFormDialog({ lead, onClose }: Props) {
  const queryClient = useQueryClient();
  const [fields, setFields] = useState({
    title: lead?.title ?? "",
    contactName: lead?.contactName ?? "",
    email: lead?.email ?? "",
    phone: lead?.phone ?? "",
    source: lead?.source ?? "",
    notes: lead?.notes ?? "",
  });
  const [partnerId, setPartnerId] = useState<number | null>(lead?.partnerId ?? null);

  const mutation = useMutation({
    mutationFn: () => {
      const payload: CrmLeadWriteRequest = {
        title: fields.title.trim(),
        contactName: optionalText(fields.contactName),
        email: optionalText(fields.email),
        phone: optionalText(fields.phone),
        partnerId,
        source: optionalText(fields.source),
        notes: optionalText(fields.notes),
      };
      return lead ? CrmLeadService.update(lead.id, payload) : CrmLeadService.create(payload);
    },
    onSuccess: () => {
      toast.success(lead ? "Lead actualizado." : "Lead creado.");
      queryClient.invalidateQueries({ queryKey: crmLeadQueryKeys.all });
      onClose();
    },
  });

  const disabled = mutation.isPending;

  const input = (
    key: Exclude<keyof typeof fields, "notes">,
    label: string,
    maxLength: number,
    type = "text",
  ) => (
    <CrmField id={`crm-lead-${key}`} label={label}>
      <Input
        id={`crm-lead-${key}`}
        type={type}
        value={fields[key]}
        maxLength={maxLength}
        required={key === "title"}
        disabled={disabled}
        onChange={(e) => setFields((current) => ({ ...current, [key]: e.target.value }))}
      />
    </CrmField>
  );

  return (
    <CrmFormDialog
      title={lead ? "Editar lead" : "Nuevo lead"}
      description="Registra el interés comercial y los datos de contacto."
      submitLabel={lead ? "Guardar cambios" : "Crear lead"}
      errorFallback="No se pudo guardar el lead."
      pending={disabled}
      error={mutation.error}
      canSubmit={fields.title.trim() !== ""}
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      {input("title", "Título", CRM_FIELD_LIMITS.title)}
      <div className="grid gap-4 sm:grid-cols-2">
        {input("contactName", "Contacto", CRM_FIELD_LIMITS.title)}
        {input("source", "Origen", CRM_FIELD_LIMITS.source)}
        {input("email", "Correo", CRM_FIELD_LIMITS.email, "email")}
        {input("phone", "Teléfono", CRM_FIELD_LIMITS.phone)}
      </div>
      <CrmField
        id="crm-lead-partner"
        label="Partner"
        hint="Opcional al registrar; obligatorio para convertir el lead en oportunidad."
      >
        <CrmPartnerSelect
          id="crm-lead-partner"
          value={partnerId}
          onChange={setPartnerId}
          disabled={disabled}
          clearable
        />
      </CrmField>
      <CrmField id="crm-lead-notes" label="Notas">
        <Textarea
          id="crm-lead-notes"
          value={fields.notes}
          maxLength={CRM_FIELD_LIMITS.notes}
          disabled={disabled}
          onChange={(e) => setFields((current) => ({ ...current, notes: e.target.value }))}
        />
      </CrmField>
    </CrmFormDialog>
  );
}
