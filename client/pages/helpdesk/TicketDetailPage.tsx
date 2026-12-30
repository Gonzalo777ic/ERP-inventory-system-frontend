import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, FileText, LifeBuoy, Loader2, Pencil, Timer, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HelpdeskService, type Ticket, type TicketTransition } from "@/api/services/helpdeskService";
import {
  HELPDESK_KEY,
  isTicketOpen,
  TICKET_PRIORITY,
  TICKET_STATUS,
  ticketActions,
  useSlaLookup,
  type TicketAction,
} from "./helpdeskPresentation";
import { formatHours, formatWhen, LIST_STALE_MS, OPERATIONS_PATHS, parseRouteId, statusView } from "./operationsFormat";
import { useAction, usePartnersLookup, useUsersLookup } from "./operationsLookups";
import { DetailItem, LookupField, PageHeader, Panel, QueryBoundary, SectionTitle, StatusBadge, useConfirm } from "./operationsUi";
import { TicketAttachmentsPanel } from "./TicketAttachmentsPanel";
import { TicketFormDialog } from "./TicketFormDialog";

function AssignmentPanel({ ticket }: { ticket: Ticket }) {
  const users = useUsersLookup();
  const [assignee, setAssignee] = useState<number | null>(ticket.assigneeUserId);
  const assign = useAction((userId: number | null) => HelpdeskService.assignTicket(ticket.id, userId), {
    invalidate: HELPDESK_KEY,
    success: "Asignación actualizada.",
    failure: "No se pudo actualizar la asignación.",
  });
  const open = isTicketOpen(ticket.status);

  return (
    <Panel className="space-y-4 p-6">
      <SectionTitle icon={UserCheck}>Asignación</SectionTitle>
      {open ? (
        <>
          <LookupField
            id="assign-user"
            label="Responsable"
            lookup={users}
            value={assignee}
            onChange={setAssignee}
            placeholder="Sin asignar"
            optional={false}
            clearable
          />
          <Button
            variant="outline"
            disabled={assign.isPending || assignee === ticket.assigneeUserId}
            onClick={() => assign.mutate(assignee)}
          >
            {assign.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            {assignee === null && ticket.assigneeUserId !== null ? "Quitar asignación" : "Guardar asignación"}
          </Button>
        </>
      ) : (
        <dl>
          <DetailItem label="Responsable">{users.nameOf(ticket.assigneeUserId, "Sin asignar")}</DetailItem>
        </dl>
      )}
    </Panel>
  );
}

function Deadline({ label, hours, deadline, breached }: { label: string; hours: number; deadline: string; breached: boolean }) {
  return (
    <DetailItem label={`${label} (${formatHours(hours)})`}>
      <span className="flex flex-wrap items-center gap-2">
        {formatWhen(deadline)}
        <Badge variant={breached ? "danger" : "success"}>{breached ? "Vencido" : "En plazo"}</Badge>
      </span>
    </DetailItem>
  );
}

function SlaPanel({ ticket }: { ticket: Ticket }) {
  const slas = useSlaLookup();
  return (
    <Panel className="space-y-4 p-6">
      <SectionTitle icon={Timer}>Plazos SLA</SectionTitle>
      <dl className="space-y-4">
        <DetailItem label="SLA aplicado">{slas.nameOf(ticket.slaId, "Plazos por defecto")}</DetailItem>
        <Deadline label="Primera respuesta" hours={ticket.slaResponseHours} deadline={ticket.responseDeadline} breached={ticket.responseBreached} />
        <Deadline label="Resolución" hours={ticket.slaResolutionHours} deadline={ticket.resolutionDeadline} breached={ticket.resolutionBreached} />
        <DetailItem label="Respondido">{formatWhen(ticket.firstResponseAt)}</DetailItem>
        <DetailItem label="Resuelto">{formatWhen(ticket.resolvedAt)}</DetailItem>
        <DetailItem label="Cerrado">{formatWhen(ticket.closedAt)}</DetailItem>
      </dl>
    </Panel>
  );
}

function TicketDetail({ ticket }: { ticket: Ticket }) {
  const partners = usePartnersLookup();
  const users = useUsersLookup();
  const [editing, setEditing] = useState(false);
  const { ask, dialog } = useConfirm();
  const transition = useAction((next: TicketTransition) => HelpdeskService.transitionTicket(ticket.id, next), {
    invalidate: HELPDESK_KEY,
    success: "Estado del ticket actualizado.",
    failure: "No se pudo cambiar el estado del ticket.",
  });

  const run = (action: TicketAction) => {
    if (!action.confirm) {
      transition.mutate(action.transition);
      return;
    }
    ask({
      title: `${action.label} #${ticket.id}`,
      description: action.confirm.description,
      confirmLabel: action.label,
      destructive: action.confirm.destructive,
      run: () => transition.mutateAsync(action.transition),
    });
  };

  const actions = ticketActions(ticket.status);

  return (
    <>
      <PageHeader icon={LifeBuoy} title={`#${ticket.id} · ${ticket.subject}`} description={`Creado el ${formatWhen(ticket.createdAt)}`}>
        {isTicketOpen(ticket.status) ? (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-5 w-5" />
            Editar
          </Button>
        ) : null}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge view={statusView(TICKET_STATUS, ticket.status)} />
        <StatusBadge view={statusView(TICKET_PRIORITY, ticket.priority)} />
        {actions.map((action) => (
          <Button
            key={action.transition}
            variant={action.primary ? "default" : "outline"}
            disabled={transition.isPending}
            onClick={() => run(action)}
          >
            {transition.isPending && transition.variables === action.transition ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            {action.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel className="space-y-4 p-6">
            <SectionTitle icon={FileText}>Detalle</SectionTitle>
            <p className="whitespace-pre-wrap text-sm">{ticket.description ?? "Sin descripción."}</p>
            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailItem label="Contacto">{partners.nameOf(ticket.partnerId)}</DetailItem>
              <DetailItem label="Reportado por">{users.nameOf(ticket.reporterUserId)}</DetailItem>
            </dl>
          </Panel>
          <TicketAttachmentsPanel ticket={ticket} />
        </div>
        <div className="space-y-6">
          <AssignmentPanel key={ticket.assigneeUserId ?? "none"} ticket={ticket} />
          <SlaPanel ticket={ticket} />
        </div>
      </div>

      {editing ? <TicketFormDialog ticket={ticket} onClose={() => setEditing(false)} /> : null}
      {dialog}
    </>
  );
}

export default function TicketDetailPage() {
  const id = parseRouteId(useParams().id);
  const ticket = useQuery({
    queryKey: [...HELPDESK_KEY, "ticket", id],
    queryFn: () => HelpdeskService.getTicket(id),
    enabled: id !== null,
    staleTime: LIST_STALE_MS,
  });

  return (
    <div className="space-y-6 p-6">
      <Button variant="ghost" asChild>
        <Link to={OPERATIONS_PATHS.helpdesk}>
          <ArrowLeft className="h-5 w-5" />
          Volver a la bandeja
        </Link>
      </Button>
      <QueryBoundary
        query={ticket}
        loading="Cargando ticket..."
        failure="No se pudo cargar el ticket."
        isEmpty={!ticket.data}
        empty="El ticket solicitado no existe."
      >
        {ticket.data ? <TicketDetail ticket={ticket.data} /> : null}
      </QueryBoundary>
    </div>
  );
}
