import { CalendarCheck, type LucideIcon } from "lucide-react";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import type { CrmAgendaItemView } from "../../types/crmActivity";
import { CrmActivityList } from "./CrmActivityList";
import { formatLocalDate } from "./crmDates";
import { agendaContext, CrmReminderList, useCrmAgenda } from "./CrmReminders";
import { CrmLoading, CrmPageHeader } from "./CrmUi";

export default function CrmTasksPage() {
  const agendaQuery = useCrmAgenda();
  const agenda = agendaQuery.data;

  return (
    <div className="p-6 space-y-6">
      <CrmPageHeader
        icon={CalendarCheck}
        title="Tareas de hoy"
        subtitle={
          agenda
            ? formatLocalDate(agenda.date)
            : "Actividades de seguimiento pendientes de las oportunidades."
        }
        actions={null}
      />

      {agendaQuery.isLoading ? (
        <CrmLoading label="Cargando tareas…" />
      ) : agendaQuery.isError ? (
        <CommercialErrorState
          error={agendaQuery.error}
          fallback="Error al cargar las tareas."
          retrying={agendaQuery.isFetching}
          onRetry={() => void agendaQuery.refetch()}
        />
      ) : agenda ? (
        <>
          <CrmReminderList reminders={agenda.reminders} />
          {agenda.overdue.length > 0 ? (
            <Section title="Vencidas" items={agenda.overdue} emptyText="" />
          ) : null}
          <Section
            icon={CalendarCheck}
            title="Hoy"
            items={agenda.today}
            emptyText="No tienes actividades pendientes para hoy."
          />
          {agenda.upcoming.length > 0 ? (
            <Section title="Próximas" items={agenda.upcoming} emptyText="" />
          ) : null}
          {agenda.unscheduled.length > 0 ? (
            <Section title="Sin fecha" items={agenda.unscheduled} emptyText="" />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  items,
  emptyText,
}: {
  icon?: LucideIcon;
  title: string;
  items: CrmAgendaItemView[];
  emptyText: string;
}) {
  return (
    <section className="rounded-lg bg-card shadow-xl overflow-hidden border border-border">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        {Icon ? <Icon className="h-6 w-6 text-primary" /> : null}
        <h2 className={Icon ? "text-2xl font-bold" : "text-lg font-semibold"}>{title}</h2>
        <span className="text-sm text-muted-foreground tabular-nums">{items.length}</span>
      </div>
      <CrmActivityList
        rows={items.map((item) => ({ activity: item.activity, context: agendaContext(item) }))}
        emptyText={emptyText}
      />
    </section>
  );
}
