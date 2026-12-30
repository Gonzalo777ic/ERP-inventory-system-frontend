import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { CrmActivityService, crmActivityQueryKeys } from "../../api/services/crmActivityService";
import { CRM_QUERY_STALE_MS } from "../../api/services/crmService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Input } from "../../components/ui/input";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import { Textarea } from "../../components/ui/textarea";
import {
  CRM_ACTIVITY_TYPE_LABELS,
  type CrmActivityDto,
  type CrmActivityType,
} from "../../types/crmActivity";
import { CrmAssigneeField } from "./CrmAssignee";
import { fromDateTimeInput, toDateTimeInput } from "./crmDates";
import { CRM_FIELD_LIMITS, CrmField, CrmFormDialog, optionalText } from "./CrmUi";

const ACTIVITY_NOTES_MAX_LENGTH = 2000;

export function CrmActivityFormDialog({
  opportunityId,
  activity,
  onClose,
}: {
  opportunityId: number;
  activity?: CrmActivityDto;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [type, setType] = useState<CrmActivityType | null>(activity?.type ?? null);
  const [subject, setSubject] = useState(activity?.subject ?? "");
  const [notes, setNotes] = useState(activity?.notes ?? "");
  const [dueAt, setDueAt] = useState(toDateTimeInput(activity?.dueAt ?? null));
  const [reminderAt, setReminderAt] = useState(toDateTimeInput(activity?.reminderAt ?? null));
  const [assigneeUserId, setAssigneeUserId] = useState<number | null>(activity?.assigneeUserId ?? null);

  const typesQuery = useQuery({
    queryKey: crmActivityQueryKeys.types(),
    queryFn: () => CrmActivityService.listTypes(),
    enabled: !activity,
    staleTime: CRM_QUERY_STALE_MS,
  });

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        subject: subject.trim(),
        notes: optionalText(notes),
        dueAt: fromDateTimeInput(dueAt, activity?.dueAt),
        reminderAt: fromDateTimeInput(reminderAt, activity?.reminderAt),
        assigneeUserId,
      };
      return activity
        ? CrmActivityService.reschedule(activity.id, payload)
        : CrmActivityService.schedule(opportunityId, { ...payload, type });
    },
    onSuccess: () => {
      toast.success(activity ? "Actividad actualizada." : "Actividad programada.");
      queryClient.invalidateQueries({ queryKey: crmActivityQueryKeys.all });
      onClose();
    },
  });
  const disabled = mutation.isPending;

  return (
    <CrmFormDialog
      title={activity ? "Editar actividad" : "Nueva actividad"}
      description="Seguimiento de la oportunidad con recordatorio interno."
      submitLabel={activity ? "Guardar cambios" : "Programar actividad"}
      errorFallback="No se pudo guardar la actividad."
      pending={disabled}
      error={mutation.error}
      canSubmit={type != null && subject.trim() !== ""}
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      <CrmField id="crm-activity-type" label="Tipo">
        {activity ? (
          <Input id="crm-activity-type" value={CRM_ACTIVITY_TYPE_LABELS[activity.type]} disabled />
        ) : typesQuery.isError ? (
          <CommercialErrorState
            error={typesQuery.error}
            fallback="Error al cargar tipos de actividad."
            retrying={typesQuery.isFetching}
            onRetry={() => void typesQuery.refetch()}
          />
        ) : (
          <SearchableDropdown<string>
            id="crm-activity-type"
            options={(typesQuery.data ?? []).map((item) => ({
              value: item.key,
              label: CRM_ACTIVITY_TYPE_LABELS[item.key as CrmActivityType] ?? item.label,
            }))}
            value={type}
            placeholder={typesQuery.isLoading ? "Cargando…" : "Selecciona un tipo"}
            disabled={disabled || typesQuery.isLoading}
            onValueChange={(next) => setType(next === "" ? null : (next as CrmActivityType))}
          />
        )}
      </CrmField>
      <CrmField id="crm-activity-subject" label="Asunto">
        <Input
          id="crm-activity-subject"
          value={subject}
          maxLength={CRM_FIELD_LIMITS.title}
          onChange={(e) => setSubject(e.target.value)}
          disabled={disabled}
          required
        />
      </CrmField>
      <CrmAssigneeField
        value={assigneeUserId}
        onChange={setAssigneeUserId}
        assigned={activity?.assigneeUserId != null}
        disabled={disabled}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CrmField id="crm-activity-due" label="Vencimiento">
          <Input
            id="crm-activity-due"
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            disabled={disabled}
          />
        </CrmField>
        <CrmField
          id="crm-activity-reminder"
          label="Recordatorio"
          hint="Se muestra dentro del CRM a partir de esa hora."
        >
          <Input
            id="crm-activity-reminder"
            type="datetime-local"
            value={reminderAt}
            max={dueAt || undefined}
            onChange={(e) => setReminderAt(e.target.value)}
            disabled={disabled}
          />
        </CrmField>
      </div>
      <CrmField id="crm-activity-notes" label="Notas">
        <Textarea
          id="crm-activity-notes"
          value={notes}
          maxLength={ACTIVITY_NOTES_MAX_LENGTH}
          onChange={(e) => setNotes(e.target.value)}
          disabled={disabled}
        />
      </CrmField>
    </CrmFormDialog>
  );
}

export function CrmActivityCloseDialog({
  activity,
  mode,
  onClose,
}: {
  activity: CrmActivityDto;
  mode: "complete" | "cancel";
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const completing = mode === "complete";
  const [text, setText] = useState(completing ? activity.notes ?? "" : "");

  const mutation = useMutation({
    mutationFn: () =>
      completing
        ? CrmActivityService.complete(activity.id, optionalText(text))
        : CrmActivityService.cancel(activity.id, text.trim()),
    onSuccess: () => {
      toast.success(completing ? "Actividad completada." : "Actividad cancelada.");
      queryClient.invalidateQueries({ queryKey: crmActivityQueryKeys.all });
      onClose();
    },
  });

  return (
    <CrmFormDialog
      title={completing ? "Completar actividad" : "Cancelar actividad"}
      description={activity.subject}
      submitLabel={completing ? "Completar" : "Cancelar actividad"}
      errorFallback="No se pudo cerrar la actividad."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={completing || text.trim() !== ""}
      destructive={!completing}
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      <CrmField id="crm-activity-close" label={completing ? "Notas de cierre" : "Motivo"}>
        <Textarea
          id="crm-activity-close"
          value={text}
          maxLength={completing ? ACTIVITY_NOTES_MAX_LENGTH : CRM_FIELD_LIMITS.reason}
          onChange={(e) => setText(e.target.value)}
          disabled={mutation.isPending}
          required={!completing}
        />
      </CrmField>
    </CrmFormDialog>
  );
}
