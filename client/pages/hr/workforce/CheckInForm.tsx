import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/api/http";
import { AttendanceService, type AttendanceEntry, type AttendancePolicy } from "@/api/services/hrAttendanceService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Textarea } from "@/components/ui/textarea";
import type { EmployeeResponse } from "@/types/hr/employee";
import { clockOf, nowTimeInput, timeInput, todayInput } from "./workforceFormat";
import { employeeOptions, FormField, SubmitButton } from "./workforceUi";

const NOTE_MAX = 255;

type Errors = Partial<Record<"employee" | "date" | "checkIn", string>>;

export function CheckInForm({
  employees,
  policy,
  defaultEmployeeId,
  onSaved,
  onClose,
}: {
  employees: EmployeeResponse[];
  policy: AttendancePolicy;
  defaultEmployeeId: number | null;
  onSaved: (entry: AttendanceEntry) => void;
  onClose: () => void;
}) {
  const [employeeId, setEmployeeId] = useState<number | null>(defaultEmployeeId);
  const [workDate, setWorkDate] = useState(todayInput());
  const [checkIn, setCheckIn] = useState(nowTimeInput());
  const [checkOut, setCheckOut] = useState("");
  const [scheduledStart, setScheduledStart] = useState(timeInput(policy.defaultStart));
  const [scheduledEnd, setScheduledEnd] = useState(timeInput(policy.defaultEnd));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const save = useMutation({
    mutationFn: () =>
      AttendanceService.checkIn({
        employeeId: employeeId as number,
        workDate,
        checkIn,
        checkOut: checkOut || null,
        scheduledStart: scheduledStart || null,
        scheduledEnd: scheduledEnd || null,
        note: note.trim() || null,
      }),
    onSuccess: (entry) => {
      toast.success("Asistencia registrada.");
      onSaved(entry);
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo registrar la asistencia.")),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {
      employee: employeeId == null ? "Selecciona un trabajador." : undefined,
      date: workDate ? undefined : "Indica la fecha.",
      checkIn: checkIn ? undefined : "Indica la hora de entrada.",
    };
    setErrors(next);
    if (!Object.values(next).some(Boolean)) save.mutate();
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <FormField id="att-employee" label="Trabajador" error={errors.employee}>
        <SearchableDropdown<number>
          id="att-employee"
          options={employeeOptions(employees)}
          value={employeeId}
          onValueChange={(value) => setEmployeeId(value === "" ? null : Number(value))}
          placeholder="Buscar trabajador…"
          searchPlaceholder="Nombre o documento"
          emptyText="No hay trabajadores que coincidan."
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="att-date" label="Fecha" error={errors.date}>
          <Input id="att-date" type="date" max={todayInput()} value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
        </FormField>
        <FormField id="att-in" label="Entrada" error={errors.checkIn}>
          <Input id="att-in" type="time" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
        </FormField>
        <FormField id="att-out" label="Salida (opcional)">
          <Input id="att-out" type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        </FormField>
      </div>
      <fieldset className="space-y-2 rounded-md border border-border p-3">
        <legend className="px-1 text-sm font-semibold">Horario programado</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="att-start" label="Inicio">
            <Input id="att-start" type="time" value={scheduledStart} onChange={(e) => setScheduledStart(e.target.value)} />
          </FormField>
          <FormField id="att-end" label="Fin">
            <Input id="att-end" type="time" value={scheduledEnd} onChange={(e) => setScheduledEnd(e.target.value)} />
          </FormField>
        </div>
        <p className="text-xs text-muted-foreground">
          Tolerancia de {policy.graceMinutes} min. Las horas extra se cuentan desde {policy.minimumOvertimeMinutes} min
          después del fin. Se descuentan {policy.breakMinutes} min de refrigerio.
        </p>
      </fieldset>
      <FormField id="att-note" label="Observación">
        <Textarea id="att-note" value={note} maxLength={NOTE_MAX} onChange={(e) => setNote(e.target.value)} />
      </FormField>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
          Cancelar
        </Button>
        <SubmitButton pending={save.isPending} label="Registrar asistencia" />
      </div>
    </form>
  );
}

export function CheckOutForm({
  entry,
  onSaved,
  onClose,
}: {
  entry: AttendanceEntry;
  onSaved: (entry: AttendanceEntry) => void;
  onClose: () => void;
}) {
  const [checkOut, setCheckOut] = useState(entry.workDate === todayInput() ? nowTimeInput() : clockOf(entry.scheduledEnd));
  const [error, setError] = useState<string>();
  const save = useMutation({
    mutationFn: () => AttendanceService.checkOut(entry.id, checkOut),
    onSuccess: (saved) => {
      toast.success("Salida registrada.");
      onSaved(saved);
    },
    onError: (failure) => toast.error(readApiError(failure, "No se pudo registrar la salida.")),
  });

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setError(checkOut ? undefined : "Indica la hora de salida.");
        if (checkOut) save.mutate();
      }}
    >
      <FormField
        id="att-checkout"
        label="Hora de salida"
        error={error}
        hint={`Entrada a las ${clockOf(entry.checkedInAt)}. Una hora anterior a la entrada se toma como del día siguiente.`}
      >
        <Input id="att-checkout" type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
      </FormField>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
          Cancelar
        </Button>
        <SubmitButton pending={save.isPending} label="Registrar salida" />
      </div>
    </form>
  );
}
