import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/api/http";
import { PositionService, type Department, type Position } from "@/api/services/hrOrganizationService";
import { Button } from "@/components/ui/button";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import type { EmployeeResponse } from "@/types/hr/employee";
import { positionWrite } from "./useOrganization";
import { employeeOptions, FormField, SubmitButton } from "./workforceUi";

export default function PositionHoldersForm({
  position,
  positions,
  departments,
  employees,
  onSaved,
  onClose,
}: {
  position: Position;
  positions: Position[];
  departments: Department[];
  employees: EmployeeResponse[];
  onSaved: () => void;
  onClose: () => void;
}) {
  const [holders, setHolders] = useState<number[]>(position.employeeIds ?? []);
  const byId = new Map(employees.map((employee) => [employee.id, employee]));
  const currentPosition = new Map<number, string>();
  positions.forEach((other) => {
    if (other.id !== position.id) other.employeeIds?.forEach((id) => currentPosition.set(id, other.name));
  });
  const available = employeeOptions(employees.filter((employee) => !holders.includes(employee.id))).map((option) => {
    const elsewhere = currentPosition.get(option.value);
    return elsewhere ? { ...option, label: `${option.label} (${elsewhere})` } : option;
  });

  const save = useMutation({
    mutationFn: () => PositionService.update(position.id, positionWrite(position, departments, holders)),
    onSuccess: () => {
      toast.success("Ocupantes del puesto actualizados.");
      onSaved();
    },
    onError: (error) => toast.error(readApiError(error, "No se pudieron asignar los trabajadores.")),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <FormField
        id="holder-picker"
        label="Agregar trabajador"
        hint="Si ya ocupa otro puesto, pasará a este al guardar."
      >
        <SearchableDropdown<number>
          id="holder-picker"
          options={available}
          value={null}
          onValueChange={(value) => value !== "" && setHolders((list) => [...list, Number(value)])}
          placeholder="Buscar trabajador…"
          searchPlaceholder="Nombre o documento"
          emptyText="No hay trabajadores disponibles."
        />
      </FormField>
      {holders.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">Este puesto está vacante.</p>
      ) : (
        <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-md border border-border">
          {holders.map((id) => {
            const employee = byId.get(id);
            const label = employee?.displayName ?? `Trabajador ${id}`;
            return (
              <li key={id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span>
                  <span className="font-medium">{label}</span>
                  {employee && <span className="ml-2 text-muted-foreground">{employee.documentNumber}</span>}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Quitar a ${label}`}
                  onClick={() => setHolders((list) => list.filter((item) => item !== id))}
                >
                  <X className="h-4 w-4" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
          Cancelar
        </Button>
        <SubmitButton pending={save.isPending} label="Guardar ocupantes" />
      </div>
    </form>
  );
}
