import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Archive, ArrowLeft, FolderKanban, Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProjectService, type Project, type ProjectTransition } from "@/api/services/projectService";
import { formatWhen, LIST_STALE_MS, OPERATIONS_PATHS, parseRouteId, statusView } from "../helpdesk/operationsFormat";
import { useAction, usePartnersLookup, useUsersLookup } from "../helpdesk/operationsLookups";
import { DetailItem, PageHeader, Panel, QueryBoundary, RETIRE_NOTICE, StatusBadge, useConfirm } from "../helpdesk/operationsUi";
import { ProjectBudgetPanel } from "./ProjectBudgetPanel";
import { ProjectFormDialog } from "./ProjectFormDialog";
import { allowsPlanning, PROJECT_STATUS, PROJECTS_KEY } from "./projectPresentation";
import { ProjectTasksPanel } from "./ProjectTasksPanel";
import { ProjectTimesheetsPanel } from "./ProjectTimesheetsPanel";

function ProjectDetail({ project }: { project: Project }) {
  const navigate = useNavigate();
  const partners = usePartnersLookup();
  const users = useUsersLookup();
  const [editing, setEditing] = useState(false);
  const { ask, dialog } = useConfirm();
  const transition = useAction((next: ProjectTransition) => ProjectService.transition(project.id, next), {
    invalidate: PROJECTS_KEY,
    success: "Estado del proyecto actualizado.",
    failure: "No se pudo cambiar el estado del proyecto.",
  });
  const retire = useAction(() => ProjectService.retire(project.id), {
    invalidate: [...PROJECTS_KEY, "list"],
    success: "Proyecto dado de baja.",
    failure: "No se pudo dar de baja el proyecto.",
    onDone: () => navigate(OPERATIONS_PATHS.projects),
  });
  const active = allowsPlanning(project.status);

  return (
    <>
      <PageHeader icon={FolderKanban} title={`${project.code} · ${project.name}`} description={project.description ?? undefined}>
        <Button
          variant="outline"
          onClick={() =>
            ask({
              title: `Dar de baja ${project.code}`,
              description: `${RETIRE_NOTICE} Sus tareas y partes de horas no se borran.`,
              confirmLabel: "Dar de baja",
              destructive: true,
              run: () => retire.mutateAsync(undefined),
            })
          }
        >
          <Archive className="h-5 w-5" />
          Dar de baja
        </Button>
        {active ? (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-5 w-5" />
            Editar
          </Button>
        ) : null}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge view={statusView(PROJECT_STATUS, project.status)} />
        {project.status === "DRAFT" ? (
          <Button className="shadow-md" disabled={transition.isPending} onClick={() => transition.mutate("activate")}>
            {transition.isPending && transition.variables === "activate" ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            Activar proyecto
          </Button>
        ) : null}
        {project.status === "OPEN" ? (
          <Button
            className="shadow-md"
            onClick={() =>
              ask({
                title: `Completar ${project.code}`,
                description: "El proyecto quedará cerrado y no admitirá nuevas tareas ni horas.",
                confirmLabel: "Completar proyecto",
                run: () => transition.mutateAsync("complete"),
              })
            }
          >
            Completar proyecto
          </Button>
        ) : null}
        {active ? (
          <Button
            variant="outline"
            onClick={() =>
              ask({
                title: `Cancelar ${project.code}`,
                description: "El proyecto quedará cancelado y seguirá visible en la lista.",
                confirmLabel: "Cancelar proyecto",
                destructive: true,
                run: () => transition.mutateAsync("cancel"),
              })
            }
          >
            Cancelar proyecto
          </Button>
        ) : null}
      </div>

      <Panel className="p-6">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DetailItem label="Cliente">{partners.nameOf(project.partnerId)}</DetailItem>
          <DetailItem label="Responsable">{users.nameOf(project.managerUserId, "Sin responsable")}</DetailItem>
          <DetailItem label="Creado">{formatWhen(project.createdAt)}</DetailItem>
          <DetailItem label="Cerrado">{formatWhen(project.closedAt)}</DetailItem>
        </dl>
      </Panel>

      <Tabs defaultValue="tasks" className="space-y-4">
        <TabsList>
          <TabsTrigger value="tasks">Tareas</TabsTrigger>
          <TabsTrigger value="timesheets">Partes de horas</TabsTrigger>
          <TabsTrigger value="budget">Presupuesto</TabsTrigger>
        </TabsList>
        <TabsContent value="tasks"><ProjectTasksPanel project={project} /></TabsContent>
        <TabsContent value="timesheets"><ProjectTimesheetsPanel project={project} /></TabsContent>
        <TabsContent value="budget"><ProjectBudgetPanel project={project} /></TabsContent>
      </Tabs>

      {editing ? <ProjectFormDialog project={project} onClose={() => setEditing(false)} /> : null}
      {dialog}
    </>
  );
}

export default function ProjectDetailPage() {
  const id = parseRouteId(useParams().id);
  const project = useQuery({
    queryKey: [...PROJECTS_KEY, id, "detail"],
    queryFn: () => ProjectService.get(id),
    enabled: id !== null,
    staleTime: LIST_STALE_MS,
  });

  return (
    <div className="space-y-6 p-6">
      <Button variant="ghost" asChild>
        <Link to={OPERATIONS_PATHS.projects}>
          <ArrowLeft className="h-5 w-5" />
          Volver a proyectos
        </Link>
      </Button>
      <QueryBoundary
        query={project}
        loading="Cargando proyecto..."
        failure="No se pudo cargar el proyecto."
        isEmpty={!project.data}
        empty="El proyecto solicitado no existe."
      >
        {project.data ? <ProjectDetail project={project.data} /> : null}
      </QueryBoundary>
    </div>
  );
}
