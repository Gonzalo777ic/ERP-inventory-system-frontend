import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { CrmLeadService, crmLeadQueryKeys } from "../../api/services/crmLeadService";
import { Textarea } from "../../components/ui/textarea";
import type { CrmLeadView } from "../../types/crm";
import { CRM_FIELD_LIMITS, CrmField, CrmFormDialog, CrmRetireDialog } from "./CrmUi";

type Props = { lead: CrmLeadView; onClose: () => void };

export function CrmDisqualifyLeadDialog({ lead, onClose }: Props) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: () => CrmLeadService.disqualify(lead.id, reason.trim()),
    onSuccess: () => {
      toast.success("Lead descalificado.");
      queryClient.invalidateQueries({ queryKey: crmLeadQueryKeys.all });
      onClose();
    },
  });

  return (
    <CrmFormDialog
      title="Descalificar lead"
      description={lead.title}
      submitLabel="Descalificar"
      errorFallback="No se pudo descalificar el lead."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={reason.trim() !== ""}
      destructive
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      <CrmField id="crm-lead-reason" label="Motivo">
        <Textarea
          id="crm-lead-reason"
          value={reason}
          maxLength={CRM_FIELD_LIMITS.reason}
          disabled={mutation.isPending}
          onChange={(e) => setReason(e.target.value)}
          required
        />
      </CrmField>
    </CrmFormDialog>
  );
}

export function CrmRetireLeadDialog({ lead, onClose }: Props) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => CrmLeadService.retire(lead.id),
    onSuccess: () => {
      toast.success(`«${lead.title}» dado de baja. El histórico se conserva.`);
      queryClient.invalidateQueries({ queryKey: crmLeadQueryKeys.all });
      onClose();
    },
  });

  return (
    <CrmRetireDialog
      name={lead.title}
      pending={mutation.isPending}
      error={mutation.error}
      onConfirm={() => mutation.mutate()}
      onClose={onClose}
    />
  );
}
