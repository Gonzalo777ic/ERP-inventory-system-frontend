import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/api/http";
import { DepartmentService, PositionService, type Department, type Position } from "@/api/services/hrOrganizationService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { activeRef, departmentOptions, parentCandidates } from "./useOrganization";
import { FormField, SubmitButton } from "./workforceUi";

const CODE_MAX = 64;
const NAME_MAX = 180;

export type OrganizationTarget =
  | { kind: "department"; row: Department | null }
  | { kind: "position"; row: Position | null };

export default function OrganizationForm({
  companyId,
  target,
  departments,
  onSaved,
  onClose,
}: {
  companyId: number;
  target: OrganizationTarget;
  departments: Department[];
  onSaved: () => void;
  onClose: () => void;
}) {
  const isDepartment = target.kind === "department";
  const initialLink = target.kind === "department" ? target.row?.parentId : target.row?.departmentId;
  const [code, setCode] = useState(target.row?.code ?? "");
  const [name, setName] = useState(target.row?.name ?? "");
  const [link, setLink] = useState<number | null>(activeRef(departments, initialLink));
  const [errors, setErrors] = useState<{ code?: string; name?: string }>({});
  const candidates = isDepartment ? parentCandidates(departments, target.row?.id) : departments;

  const save = useMutation({
    mutationFn: async () => {
      const base = { code: code.trim(), name: name.trim() };
      if (target.kind === "department") {
        const body = { ...base, parentId: link };
        return target.row ? DepartmentService.update(target.row.id, body) : DepartmentService.create(companyId, body);
      }
      const body = { ...base, departmentId: link };
      return target.row ? PositionService.update(target.row.id, body) : PositionService.create(companyId, body);
    },
    onSuccess: () => {
      toast.success(isDepartment ? "Departamento guardado." : "Puesto guardado.");
      onSaved();
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo guardar.")),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = {
      code: code.trim() ? undefined : "Escribe un código.",
      name: name.trim() ? undefined : "Escribe un nombre.",
    };
    setErrors(next);
    if (!next.code && !next.name) save.mutate();
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <FormField id="org-code" label="Código" error={errors.code}>
        <Input
          id="org-code"
          value={code}
          maxLength={CODE_MAX}
          aria-invalid={Boolean(errors.code)}
          aria-describedby={errors.code ? "org-code-error" : undefined}
          onChange={(event) => setCode(event.target.value)}
        />
      </FormField>
      <FormField id="org-name" label="Nombre" error={errors.name}>
        <Input
          id="org-name"
          value={name}
          maxLength={NAME_MAX}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "org-name-error" : undefined}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      <FormField
        id="org-link"
        label={isDepartment ? "Depende de" : "Departamento"}
        hint={isDepartment ? "Déjalo vacío si depende directamente de la empresa." : "Ubica el puesto en el organigrama."}
      >
        <SearchableDropdown<number>
          id="org-link"
          options={departmentOptions(candidates)}
          value={link}
          onValueChange={(value) => setLink(value === "" ? null : Number(value))}
          placeholder={isDepartment ? "Empresa (nivel superior)" : "Sin departamento"}
          searchPlaceholder="Nombre o código"
          emptyText="No hay departamentos que coincidan."
          clearable
        />
      </FormField>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
          Cancelar
        </Button>
        <SubmitButton pending={save.isPending} label={isDepartment ? "Guardar departamento" : "Guardar puesto"} />
      </div>
    </form>
  );
}
