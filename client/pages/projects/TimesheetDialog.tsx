import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProjectService, type Project, type Timesheet, type TimesheetUpdateRequest } from "@/api/services/projectService";
import { isInvalidNumber, numberText, optionalNumber, optionalText } from "../helpdesk/operationsFormat";
import { useAction, useUsersLookup, type Lookup } from "../helpdesk/operationsLookups";
import { Field, FormDialog, LookupField } from "../helpdesk/operationsUi";
import { PROJECTS_KEY, useEmployeesLookup } from "./projectPresentation";
import { useProjectTasks } from "./ProjectTasksPanel";

const DESCRIPTION_MAX = 1000;

type Errors = Partial<Record<"worker" | "date" | "hours" | "amount", string>>;

export function useTasksLookup(projectId: number): Lookup {
  const tasks = useProjectTasks(projectId);
  const options = useMemo(() => (tasks.data ?? []).map((task) => ({ value: task.id, label: task.name })), [tasks.data]);
  return {
    options,
    isLoading: tasks.isLoading,
    error: tasks.error,
    retry: () => void tasks.refetch(),
    nameOf: (id, empty = "—") =>
      id === null || id === undefined ? empty : options.find((option) => option.value === id)?.label ?? `#${id}`,
  };
}

export function TimesheetDialog({
  project,
  entry,
  onClose,
}: {
  project: Project;
  entry: Timesheet | null;
  onClose: () => void;
}) {
  const tasks = useTasksLookup(project.id);
  const employees = useEmployeesLookup();
  const users = useUsersLookup();
  const [taskId, setTaskId] = useState<number | null>(entry?.taskId ?? null);
  const [employeeId, setEmployeeId] = useState<number | null>(entry?.employeeId ?? null);
  const [userId, setUserId] = useState<number | null>(entry?.userId ?? null);
  const [workDate, setWorkDate] = useState(entry?.workDate ?? format(new Date(), "yyyy-MM-dd"));
  const [hours, setHours] = useState(numberText(entry?.hours));
  const [amount, setAmount] = useState(numberText(entry?.billableAmount));
  const [description, setDescription] = useState(entry?.description ?? "");
  const [errors, setErrors] = useState<Errors>({});

  const save = useAction(
    (request: TimesheetUpdateRequest) =>
      entry
        ? ProjectService.updateTimesheet(project.id, entry.id, { ...request, description: request.description ?? "" })
        : ProjectService.createTimesheet(project.id, { ...request, taskId, employeeId, userId }),
    {
      invalidate: PROJECTS_KEY,
      success: entry ? "Parte de horas actualizado." : "Parte de horas registrado.",
      failure: "No se pudo guardar el parte de horas.",
      onDone: onClose,
    },
  );

  const submit = () => {
    const workedHours = optionalNumber(hours);
    const billable = optionalNumber(amount);
    const next: Errors = {
      worker: employeeId === null && userId === null ? "Elige un empleado o un usuario." : undefined,
      date: workDate ? undefined : "Indica la fecha.",
      hours: workedHours === null || workedHours <= 0 ? "Indica las horas trabajadas." : undefined,
      amount: isInvalidNumber(amount) || (billable ?? 0) < 0 ? "Indica un importe igual o mayor que cero." : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    save.mutate({
      workDate,
      hours: workedHours,
      billableAmount: billable,
      currency: billable === null ? null : project.currency,
      description: optionalText(description),
    });
  };

  return (
    <FormDialog
      wide
      title={entry ? "Editar parte de horas" : "Registrar horas"}
      description="El parte queda en borrador hasta que lo confirmes."
      submitLabel={entry ? "Guardar cambios" : "Registrar horas"}
      pending={save.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <LookupField
          id="timesheet-employee"
          label="Empleado"
          lookup={employees}
          value={employeeId}
          onChange={setEmployeeId}
          placeholder="Buscar empleado…"
          optional={false}
          clearable
          disabled={entry !== null}
          error={errors.worker}
        />
        <LookupField
          id="timesheet-user"
          label="Usuario"
          lookup={users}
          value={userId}
          onChange={setUserId}
          placeholder="Buscar usuario…"
          disabled={entry !== null}
          hint="Basta con indicar un empleado o un usuario."
        />
      </div>
      <LookupField
        id="timesheet-task"
        label="Tarea"
        lookup={tasks}
        value={taskId}
        onChange={setTaskId}
        placeholder="Sin tarea"
        disabled={entry !== null}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="timesheet-date" label="Fecha" error={errors.date}>
          <Input id="timesheet-date" type="date" value={workDate} onChange={(event) => setWorkDate(event.target.value)} />
        </Field>
        <Field id="timesheet-hours" label="Horas" error={errors.hours}>
          <Input id="timesheet-hours" inputMode="decimal" value={hours} onChange={(event) => setHours(event.target.value)} />
        </Field>
        <Field
          id="timesheet-amount"
          label={`Importe facturable (${project.currency})`}
          optional
          error={errors.amount}
          hint={entry?.billableAmount != null ? "Si lo vacías se conserva el importe anterior." : undefined}
        >
          <Input id="timesheet-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
      </div>
      <Field id="timesheet-description" label="Descripción" optional>
        <Textarea id="timesheet-description" value={description} maxLength={DESCRIPTION_MAX} onChange={(event) => setDescription(event.target.value)} />
      </Field>
    </FormDialog>
  );
}
