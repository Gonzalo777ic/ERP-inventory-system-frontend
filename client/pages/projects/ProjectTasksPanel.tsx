import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ban, CheckCircle2, ListTodo, Pencil, Play, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  ProjectService,
  type Project,
  type ProjectTask,
  type TaskRequest,
  type TaskTransition,
} from "@/api/services/projectService";
import { formatHours, isInvalidNumber, LIST_STALE_MS, numberText, optionalNumber, optionalText, statusView } from "../helpdesk/operationsFormat";
import { useAction, useUsersLookup } from "../helpdesk/operationsLookups";
import { Field, FormDialog, LookupField, Panel, QueryBoundary, RowAction, SectionTitle, StatusBadge, useConfirm } from "../helpdesk/operationsUi";
import { allowsPlanning, allowsWork, isTaskOpen, PROJECTS_KEY, TASK_STATUS } from "./projectPresentation";

const NAME_MAX = 200;
const DESCRIPTION_MAX = 1000;

export const useProjectTasks = (projectId: number) =>
  useQuery({
    queryKey: [...PROJECTS_KEY, projectId, "tasks"],
    queryFn: () => ProjectService.listTasks(projectId),
    staleTime: LIST_STALE_MS,
  });

function TaskDialog({ projectId, task, onClose }: { projectId: number; task: ProjectTask | null; onClose: () => void }) {
  const users = useUsersLookup();
  const [name, setName] = useState(task?.name ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [assigneeUserId, setAssigneeUserId] = useState<number | null>(task?.assigneeUserId ?? null);
  const [hours, setHours] = useState(numberText(task?.plannedHours));
  const [errors, setErrors] = useState<Partial<Record<"name" | "hours", string>>>({});

  const save = useAction(
    (request: TaskRequest) =>
      task ? ProjectService.updateTask(projectId, task.id, request) : ProjectService.createTask(projectId, request),
    {
      invalidate: PROJECTS_KEY,
      success: task ? "Tarea actualizada." : "Tarea creada.",
      failure: "No se pudo guardar la tarea.",
      onDone: onClose,
    },
  );

  const submit = () => {
    const next = {
      name: name.trim() ? undefined : "Escribe el nombre de la tarea.",
      hours: isInvalidNumber(hours) || (optionalNumber(hours) ?? 0) < 0 ? "Indica horas iguales o mayores que cero." : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    save.mutate({
      name: name.trim(),
      description: optionalText(description),
      assigneeUserId,
      plannedHours: optionalNumber(hours),
    });
  };

  return (
    <FormDialog
      title={task ? "Editar tarea" : "Nueva tarea"}
      description="Define el trabajo, su responsable y las horas previstas."
      submitLabel={task ? "Guardar cambios" : "Crear tarea"}
      pending={save.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field id="task-name" label="Nombre" error={errors.name}>
        <Input id="task-name" value={name} maxLength={NAME_MAX} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field id="task-description" label="Descripción" optional>
        <Textarea id="task-description" value={description} maxLength={DESCRIPTION_MAX} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <LookupField id="task-assignee" label="Responsable" lookup={users} value={assigneeUserId} onChange={setAssigneeUserId} placeholder="Sin asignar" />
        <Field id="task-hours" label="Horas planificadas" optional error={errors.hours}>
          <Input id="task-hours" inputMode="decimal" value={hours} onChange={(event) => setHours(event.target.value)} />
        </Field>
      </div>
    </FormDialog>
  );
}

export function ProjectTasksPanel({ project }: { project: Project }) {
  const users = useUsersLookup();
  const tasks = useProjectTasks(project.id);
  const [editing, setEditing] = useState<{ task: ProjectTask | null } | null>(null);
  const { ask, dialog } = useConfirm();
  const transition = useAction(
    ({ taskId, next }: { taskId: number; next: TaskTransition }) => ProjectService.transitionTask(project.id, taskId, next),
    { invalidate: PROJECTS_KEY, success: "Estado de la tarea actualizado.", failure: "No se pudo cambiar el estado de la tarea." },
  );
  const planning = allowsPlanning(project.status);
  const working = allowsWork(project.status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SectionTitle icon={ListTodo}>Tareas</SectionTitle>
        {planning ? (
          <Button variant="outline" onClick={() => setEditing({ task: null })}>
            <Plus className="h-5 w-5" />
            Nueva tarea
          </Button>
        ) : null}
      </div>
      {project.status === "DRAFT" ? (
        <p className="text-sm text-muted-foreground">Activa el proyecto para iniciar o completar tareas.</p>
      ) : null}
      <Panel>
        <QueryBoundary
          query={tasks}
          loading="Cargando tareas..."
          failure="No se pudieron cargar las tareas."
          isEmpty={!tasks.data?.length}
          empty="Este proyecto todavía no tiene tareas."
        >
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Tarea</TableHead>
                <TableHead>Responsable</TableHead>
                <TableHead className="text-right">Horas planificadas</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(tasks.data ?? []).map((task) => (
                <TableRow key={task.id} className="transition-colors duration-150">
                  <TableCell>
                    <p className="font-medium">{task.name}</p>
                    {task.description ? <p className="text-sm text-muted-foreground">{task.description}</p> : null}
                  </TableCell>
                  <TableCell>{users.nameOf(task.assigneeUserId, "Sin asignar")}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatHours(task.plannedHours)}</TableCell>
                  <TableCell><StatusBadge view={statusView(TASK_STATUS, task.status)} /></TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {planning && isTaskOpen(task.status) ? (
                      <>
                        <RowAction icon={Pencil} label={`Editar tarea ${task.name}`} onClick={() => setEditing({ task })} />
                        {working && task.status === "TODO" ? (
                          <RowAction
                            icon={Play}
                            label={`Iniciar tarea ${task.name}`}
                            disabled={transition.isPending}
                            onClick={() => transition.mutate({ taskId: task.id, next: "start" })}
                          />
                        ) : null}
                        {working ? (
                          <RowAction
                            icon={CheckCircle2}
                            label={`Completar tarea ${task.name}`}
                            disabled={transition.isPending}
                            onClick={() => transition.mutate({ taskId: task.id, next: "complete" })}
                          />
                        ) : null}
                        <RowAction
                          icon={Ban}
                          label={`Cancelar tarea ${task.name}`}
                          onClick={() =>
                            ask({
                              title: `Cancelar tarea ${task.name}`,
                              description: "La tarea quedará cancelada y seguirá visible en la lista.",
                              confirmLabel: "Cancelar tarea",
                              destructive: true,
                              run: () => transition.mutateAsync({ taskId: task.id, next: "cancel" }),
                            })
                          }
                        />
                      </>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryBoundary>
      </Panel>
      {editing ? <TaskDialog projectId={project.id} task={editing.task} onClose={() => setEditing(null)} /> : null}
      {dialog}
    </div>
  );
}
