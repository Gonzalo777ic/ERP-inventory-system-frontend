import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { FolderKanban, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectService, type ProjectFilter } from "@/api/services/projectService";
import {
  formatHours,
  formatMoney,
  LIST_PAGE_SIZE,
  LIST_STALE_MS,
  LOOKUP_STALE_MS,
  matchesQuery,
  NEWEST_FIRST,
  OPERATIONS_PATHS,
  statusView,
} from "../helpdesk/operationsFormat";
import { usePartnersLookup, useUsersLookup } from "../helpdesk/operationsLookups";
import { LookupField, PageHeader, Pager, Panel, QueryBoundary, SearchBox, StatusBadge } from "../helpdesk/operationsUi";
import { StatusFilter } from "../helpdesk/StatusFilter";
import { ProjectFormDialog } from "./ProjectFormDialog";
import { PROJECT_STATUS, PROJECTS_KEY } from "./projectPresentation";

export default function ProjectsPage() {
  const navigate = useNavigate();
  const partners = usePartnersLookup();
  const users = useUsersLookup();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [partnerId, setPartnerId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);

  const filter: ProjectFilter = {
    page,
    size: LIST_PAGE_SIZE,
    sort: NEWEST_FIRST,
    status: status ?? undefined,
    partnerId: partnerId ?? undefined,
  };
  const projects = useQuery({
    queryKey: [...PROJECTS_KEY, "list", filter],
    queryFn: () => ProjectService.list(filter),
    staleTime: LIST_STALE_MS,
  });
  const statuses = useQuery({
    queryKey: [...PROJECTS_KEY, "statuses"],
    queryFn: ProjectService.statuses,
    staleTime: LOOKUP_STALE_MS,
  });

  const content = projects.data?.content ?? [];
  const rows = content.filter((project) => matchesQuery(search, [project.code, project.name, project.description]));
  const filtered = status !== null || partnerId !== null;

  return (
    <div className="space-y-6 p-6">
      <PageHeader icon={FolderKanban} title="Proyectos" description="Planifica tareas, registra horas y controla el presupuesto.">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar en esta página" />
        <Button className="shadow-md" onClick={() => setCreating(true)}>
          <Plus className="h-5 w-5" />
          Nuevo proyecto
        </Button>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2 lg:max-w-3xl">
        <StatusFilter
          id="projects-status"
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(0);
          }}
          items={statuses.data}
          views={PROJECT_STATUS}
          isLoading={statuses.isLoading}
          isError={statuses.isError}
          onRetry={() => statuses.refetch()}
        />
        <LookupField
          id="projects-partner"
          label="Cliente"
          lookup={partners}
          value={partnerId}
          onChange={(value) => {
            setPartnerId(value);
            setPage(0);
          }}
          placeholder="Todos los clientes"
          optional={false}
          clearable
        />
      </div>

      <Panel>
        <QueryBoundary
          query={projects}
          loading="Cargando proyectos..."
          failure="No se pudieron cargar los proyectos."
          isEmpty={rows.length === 0}
          empty={
            content.length
              ? "Ningún proyecto de esta página coincide con la búsqueda."
              : filtered
                ? "No hay proyectos con esos filtros."
                : "Aún no hay proyectos. Crea el primero."
          }
        >
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Proyecto</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Responsable</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Horas confirmadas</TableHead>
                <TableHead className="text-right">Presupuesto</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((project) => (
                <TableRow
                  key={project.id}
                  className="cursor-pointer transition-colors duration-150"
                  onClick={() => navigate(OPERATIONS_PATHS.project(project.id))}
                >
                  <TableCell className="font-medium">{project.code}</TableCell>
                  <TableCell>
                    <Link
                      to={OPERATIONS_PATHS.project(project.id)}
                      className="font-medium hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {project.name}
                    </Link>
                  </TableCell>
                  <TableCell>{partners.nameOf(project.partnerId)}</TableCell>
                  <TableCell>{users.nameOf(project.managerUserId, "Sin responsable")}</TableCell>
                  <TableCell><StatusBadge view={statusView(PROJECT_STATUS, project.status)} /></TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">
                    {formatHours(project.confirmedHours)}
                    <span className="text-muted-foreground"> / {formatHours(project.plannedTaskHours)}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">
                    {formatMoney(project.plannedBudget, project.currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryBoundary>
      </Panel>
      {projects.data ? (
        <Pager page={page} totalPages={projects.data.totalPages} totalElements={projects.data.totalElements} onChange={setPage} />
      ) : null}

      {creating ? (
        <ProjectFormDialog
          project={null}
          onClose={() => setCreating(false)}
          onSaved={(project) => navigate(OPERATIONS_PATHS.project(project.id))}
        />
      ) : null}
    </div>
  );
}
