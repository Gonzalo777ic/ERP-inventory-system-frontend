import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { LifeBuoy, Plus, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { HelpdeskService, type TicketFilter } from "@/api/services/helpdeskService";
import { HELPDESK_KEY, TICKET_PRIORITY, TICKET_STATUS } from "./helpdeskPresentation";
import {
  formatWhen,
  LIST_PAGE_SIZE,
  LIST_STALE_MS,
  LOOKUP_STALE_MS,
  matchesQuery,
  NEWEST_FIRST,
  OPERATIONS_PATHS,
  statusView,
} from "./operationsFormat";
import { usePartnersLookup, useUsersLookup } from "./operationsLookups";
import { LookupField, PageHeader, Pager, Panel, QueryBoundary, SearchBox, StatusBadge } from "./operationsUi";
import { StatusFilter } from "./StatusFilter";
import { TicketFormDialog } from "./TicketFormDialog";

export default function HelpdeskInboxPage() {
  const navigate = useNavigate();
  const partners = usePartnersLookup();
  const users = useUsersLookup();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [partnerId, setPartnerId] = useState<number | null>(null);
  const [assigneeUserId, setAssigneeUserId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);

  const filter: TicketFilter = {
    page,
    size: LIST_PAGE_SIZE,
    sort: NEWEST_FIRST,
    status: status ?? undefined,
    partnerId: partnerId ?? undefined,
    assigneeUserId: assigneeUserId ?? undefined,
  };
  const tickets = useQuery({
    queryKey: [...HELPDESK_KEY, "tickets", filter],
    queryFn: () => HelpdeskService.listTickets(filter),
    staleTime: LIST_STALE_MS,
  });
  const statuses = useQuery({
    queryKey: [...HELPDESK_KEY, "statuses"],
    queryFn: HelpdeskService.statuses,
    staleTime: LOOKUP_STALE_MS,
  });

  const withReset = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(0);
  };
  const content = tickets.data?.content ?? [];
  const rows = content.filter((ticket) => matchesQuery(search, [ticket.id, ticket.subject, ticket.description]));
  const filtered = status !== null || partnerId !== null || assigneeUserId !== null;

  return (
    <div className="space-y-6 p-6">
      <PageHeader icon={LifeBuoy} title="Mesa de ayuda" description="Bandeja de tickets y cumplimiento de plazos.">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar en esta página" />
        <Button variant="outline" asChild>
          <Link to={OPERATIONS_PATHS.helpdeskSlas}>
            <Timer className="h-5 w-5" />
            Configurar SLA
          </Link>
        </Button>
        <Button className="shadow-md" onClick={() => setCreating(true)}>
          <Plus className="h-5 w-5" />
          Nuevo ticket
        </Button>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-3">
        <StatusFilter
          id="inbox-status"
          value={status}
          onChange={withReset(setStatus)}
          items={statuses.data}
          views={TICKET_STATUS}
          isLoading={statuses.isLoading}
          isError={statuses.isError}
          onRetry={() => statuses.refetch()}
        />
        <LookupField
          id="inbox-partner"
          label="Contacto"
          lookup={partners}
          value={partnerId}
          onChange={withReset(setPartnerId)}
          placeholder="Todos los contactos"
          optional={false}
          clearable
        />
        <LookupField
          id="inbox-assignee"
          label="Responsable"
          lookup={users}
          value={assigneeUserId}
          onChange={withReset(setAssigneeUserId)}
          placeholder="Todos los responsables"
          optional={false}
          clearable
        />
      </div>

      <Panel>
        <QueryBoundary
          query={tickets}
          loading="Cargando tickets..."
          failure="No se pudieron cargar los tickets."
          isEmpty={rows.length === 0}
          empty={
            content.length
              ? "Ningún ticket de esta página coincide con la búsqueda."
              : filtered
                ? "No hay tickets con esos filtros."
                : "La bandeja está vacía. Crea el primer ticket."
          }
        >
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>N.º</TableHead>
                <TableHead>Asunto</TableHead>
                <TableHead>Contacto</TableHead>
                <TableHead>Responsable</TableHead>
                <TableHead>Prioridad</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Vence resolución</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((ticket) => (
                <TableRow
                  key={ticket.id}
                  className="cursor-pointer transition-colors duration-150"
                  onClick={() => navigate(OPERATIONS_PATHS.ticket(ticket.id))}
                >
                  <TableCell className="font-medium tabular-nums">#{ticket.id}</TableCell>
                  <TableCell>
                    <Link
                      to={OPERATIONS_PATHS.ticket(ticket.id)}
                      className="font-medium hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {ticket.subject}
                    </Link>
                    <p className="text-xs text-muted-foreground">{formatWhen(ticket.createdAt)}</p>
                  </TableCell>
                  <TableCell>{partners.nameOf(ticket.partnerId)}</TableCell>
                  <TableCell>{users.nameOf(ticket.assigneeUserId, "Sin asignar")}</TableCell>
                  <TableCell><StatusBadge view={statusView(TICKET_PRIORITY, ticket.priority)} /></TableCell>
                  <TableCell><StatusBadge view={statusView(TICKET_STATUS, ticket.status)} /></TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatWhen(ticket.resolutionDeadline)}
                    {ticket.resolutionBreached || ticket.responseBreached ? (
                      <div className="mt-1">
                        <Badge variant="danger">{ticket.resolutionBreached ? "Resolución vencida" : "Respuesta vencida"}</Badge>
                      </div>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryBoundary>
      </Panel>
      {tickets.data ? (
        <Pager page={page} totalPages={tickets.data.totalPages} totalElements={tickets.data.totalElements} onChange={setPage} />
      ) : null}

      {creating ? (
        <TicketFormDialog
          ticket={null}
          onClose={() => setCreating(false)}
          onSaved={(ticket) => navigate(OPERATIONS_PATHS.ticket(ticket.id))}
        />
      ) : null}
    </div>
  );
}
