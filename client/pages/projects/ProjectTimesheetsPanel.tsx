import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ban, CheckCircle2, Clock, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectService, type Project, type Timesheet, type TimesheetTransition } from "@/api/services/projectService";
import { formatDay, formatHours, formatMoney, LIST_STALE_MS, statusView } from "../helpdesk/operationsFormat";
import { useAction, useUsersLookup } from "../helpdesk/operationsLookups";
import { Panel, QueryBoundary, RowAction, SectionTitle, StatusBadge, useConfirm } from "../helpdesk/operationsUi";
import { allowsWork, PROJECTS_KEY, TIMESHEET_STATUS, useEmployeesLookup } from "./projectPresentation";
import { TimesheetDialog, useTasksLookup } from "./TimesheetDialog";

export function ProjectTimesheetsPanel({ project }: { project: Project }) {
  const tasks = useTasksLookup(project.id);
  const employees = useEmployeesLookup();
  const users = useUsersLookup();
  const [editing, setEditing] = useState<{ entry: Timesheet | null } | null>(null);
  const { ask, dialog } = useConfirm();
  const timesheets = useQuery({
    queryKey: [...PROJECTS_KEY, project.id, "timesheets"],
    queryFn: () => ProjectService.listTimesheets(project.id),
    staleTime: LIST_STALE_MS,
  });
  const transition = useAction(
    ({ id, next }: { id: number; next: TimesheetTransition }) => ProjectService.transitionTimesheet(project.id, id, next),
    { invalidate: PROJECTS_KEY, success: "Estado del parte actualizado.", failure: "No se pudo cambiar el estado del parte." },
  );
  const working = allowsWork(project.status);

  const worker = (entry: Timesheet) =>
    [
      entry.employeeId !== null ? employees.nameOf(entry.employeeId) : null,
      entry.userId !== null ? users.nameOf(entry.userId) : null,
    ]
      .filter(Boolean)
      .join(" / ");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SectionTitle icon={Clock}>Partes de horas</SectionTitle>
        {working ? (
          <Button variant="outline" onClick={() => setEditing({ entry: null })}>
            <Plus className="h-5 w-5" />
            Registrar horas
          </Button>
        ) : null}
      </div>
      {project.status === "DRAFT" ? (
        <p className="text-sm text-muted-foreground">Activa el proyecto para registrar horas.</p>
      ) : null}
      <Panel>
        <QueryBoundary
          query={timesheets}
          loading="Cargando partes de horas..."
          failure="No se pudieron cargar los partes de horas."
          isEmpty={!timesheets.data?.length}
          empty="Este proyecto todavía no tiene horas registradas."
        >
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Persona</TableHead>
                <TableHead>Tarea</TableHead>
                <TableHead className="text-right">Horas</TableHead>
                <TableHead className="text-right">Facturable</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(timesheets.data ?? []).map((entry) => (
                <TableRow key={entry.id} className="transition-colors duration-150">
                  <TableCell className="whitespace-nowrap font-medium">{formatDay(entry.workDate)}</TableCell>
                  <TableCell>{worker(entry)}</TableCell>
                  <TableCell>
                    {tasks.nameOf(entry.taskId, "Sin tarea")}
                    {entry.description ? <p className="text-sm text-muted-foreground">{entry.description}</p> : null}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">{formatHours(entry.hours)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">
                    {formatMoney(entry.billableAmount, entry.currency)}
                  </TableCell>
                  <TableCell><StatusBadge view={statusView(TIMESHEET_STATUS, entry.status)} /></TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {working && entry.status === "DRAFT" ? (
                      <>
                        <RowAction icon={Pencil} label="Editar parte de horas" onClick={() => setEditing({ entry })} />
                        <RowAction
                          icon={CheckCircle2}
                          label="Confirmar parte de horas"
                          disabled={transition.isPending}
                          onClick={() => transition.mutate({ id: entry.id, next: "confirm" })}
                        />
                      </>
                    ) : null}
                    {entry.status !== "CANCELLED" ? (
                      <RowAction
                        icon={Ban}
                        label="Anular parte de horas"
                        onClick={() =>
                          ask({
                            title: "Anular parte de horas",
                            description: "El parte seguirá visible como anulado y dejará de contar en los totales del proyecto.",
                            confirmLabel: "Anular parte",
                            destructive: true,
                            run: () => transition.mutateAsync({ id: entry.id, next: "cancel" }),
                          })
                        }
                      />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryBoundary>
      </Panel>
      {editing ? <TimesheetDialog project={project} entry={editing.entry} onClose={() => setEditing(null)} /> : null}
      {dialog}
    </div>
  );
}
