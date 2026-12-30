import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, X } from "lucide-react";
import { readCommercialError } from "../../api/services/commercialApi";
import {
  CRM_REMINDER_REFRESH_MS,
  CrmActivityService,
  crmActivityQueryKeys,
} from "../../api/services/crmActivityService";
import { partnerLabel } from "../../api/services/partnerService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Button } from "../../components/ui/button";
import type { CrmAgendaItemView } from "../../types/crmActivity";
import { useCrmAssignees } from "./CrmAssignee";
import { formatDateTime } from "./crmDates";
import { CRM_PATHS } from "./crmPaths";

export function useCrmAgenda() {
  return useQuery({
    queryKey: crmActivityQueryKeys.agenda(),
    queryFn: () => CrmActivityService.agenda(),
    refetchInterval: CRM_REMINDER_REFRESH_MS,
  });
}

export function agendaContext(item: CrmAgendaItemView): string {
  const opportunity = item.opportunityName ?? `Oportunidad #${item.activity.opportunityId}`;
  return item.partnerId == null ? opportunity : `${opportunity} · ${partnerLabel(item)}`;
}

export function CrmReminderList({ reminders }: { reminders: CrmAgendaItemView[] }) {
  const queryClient = useQueryClient();
  const assignees = useCrmAssignees(reminders.some((item) => item.activity.assigneeUserId != null));
  const dismiss = useMutation({
    mutationFn: (id: number) => CrmActivityService.dismissReminder(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: crmActivityQueryKeys.all }),
  });

  if (reminders.length === 0) return null;

  return (
    <section
      aria-label="Recordatorios"
      className="rounded-lg border border-border bg-card shadow-md overflow-hidden"
    >
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <BellRing className="h-5 w-5 text-primary" />
        <h2 className="font-semibold">Recordatorios ({reminders.length})</h2>
      </div>
      <ul className="divide-y divide-border">
        {reminders.map((item) => (
          <li key={item.activity.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0 space-y-1">
              <p className="font-medium">{item.activity.subject}</p>
              <p className="text-sm text-muted-foreground">
                <Link
                  to={CRM_PATHS.opportunity(item.activity.opportunityId)}
                  className="text-primary hover:underline"
                >
                  {agendaContext(item)}
                </Link>
                {item.activity.dueAt ? ` · Vence ${formatDateTime(item.activity.dueAt)}` : ""}
                {` · Responsable: ${assignees.nameOf(item.activity.assigneeUserId)}`}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title="Descartar recordatorio"
              aria-label={`Descartar recordatorio de ${item.activity.subject}`}
              disabled={dismiss.isPending}
              onClick={() => dismiss.mutate(item.activity.id)}
            >
              <X className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
      {dismiss.isError && dismiss.variables != null ? (
        <div role="alert" className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
          <p className="text-sm text-destructive">
            {readCommercialError(dismiss.error, "No se pudo descartar el recordatorio.")}
          </p>
          <Button variant="outline" onClick={() => dismiss.mutate(dismiss.variables)}>
            Reintentar
          </Button>
        </div>
      ) : null}
    </section>
  );
}

/** Recordatorios activos para mostrar en el kanban. */
export function CrmReminderBanner() {
  const agendaQuery = useCrmAgenda();
  if (agendaQuery.isError) {
    return (
      <CommercialErrorState
        error={agendaQuery.error}
        fallback="Error al cargar recordatorios."
        retrying={agendaQuery.isFetching}
        onRetry={() => void agendaQuery.refetch()}
      />
    );
  }
  return <CrmReminderList reminders={agendaQuery.data?.reminders ?? []} />;
}
