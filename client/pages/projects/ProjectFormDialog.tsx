import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProjectService, type Project, type ProjectRequest } from "@/api/services/projectService";
import { isInvalidNumber, numberText, optionalNumber, optionalText } from "../helpdesk/operationsFormat";
import { useAction, usePartnersLookup, useUsersLookup } from "../helpdesk/operationsLookups";
import { Field, FormDialog, LookupField } from "../helpdesk/operationsUi";
import { PROJECTS_KEY } from "./projectPresentation";

const CODE_MAX = 64;
const NAME_MAX = 200;
const DESCRIPTION_MAX = 1000;
const CURRENCY_LENGTH = 3;

type Errors = Partial<Record<"code" | "name" | "budget" | "currency", string>>;

export function budgetError(text: string, required: boolean): string | undefined {
  if (!text.trim()) return required ? "Indica el presupuesto." : undefined;
  if (isInvalidNumber(text) || optionalNumber(text) < 0) return "Indica un importe igual o mayor que cero.";
  return undefined;
}

export function ProjectFormDialog({
  project,
  onClose,
  onSaved,
}: {
  project: Project | null;
  onClose: () => void;
  onSaved?: (project: Project) => void;
}) {
  const partners = usePartnersLookup();
  const users = useUsersLookup();
  const [code, setCode] = useState(project?.code ?? "");
  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [partnerId, setPartnerId] = useState<number | null>(project?.partnerId ?? null);
  const [managerUserId, setManagerUserId] = useState<number | null>(project?.managerUserId ?? null);
  const [budget, setBudget] = useState(numberText(project?.plannedBudget));
  const [currency, setCurrency] = useState(project?.currency ?? "");
  const [errors, setErrors] = useState<Errors>({});

  const save = useAction(
    (request: ProjectRequest) => (project ? ProjectService.update(project.id, request) : ProjectService.create(request)),
    {
      invalidate: PROJECTS_KEY,
      success: project ? "Proyecto actualizado." : "Proyecto creado.",
      failure: "No se pudo guardar el proyecto.",
      onDone: (saved) => {
        onClose();
        onSaved?.(saved);
      },
    },
  );

  const submit = () => {
    const next: Errors = {
      code: code.trim() ? undefined : "Escribe un código.",
      name: name.trim() ? undefined : "Escribe un nombre.",
      budget: budgetError(budget, project !== null),
      currency: currency.trim() && !/^[A-Za-z]{3}$/.test(currency.trim()) ? "Usa un código de tres letras." : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    save.mutate({
      code: code.trim(),
      name: name.trim(),
      description: optionalText(description),
      partnerId,
      managerUserId,
      plannedBudget: optionalNumber(budget),
      currency: optionalText(currency)?.toUpperCase() ?? null,
    });
  };

  return (
    <FormDialog
      wide
      title={project ? `Editar proyecto ${project.code}` : "Nuevo proyecto"}
      description={project ? "Actualiza los datos generales del proyecto." : "El proyecto se crea como borrador."}
      submitLabel={project ? "Guardar cambios" : "Crear proyecto"}
      pending={save.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="project-code" label="Código" error={errors.code}>
          <Input id="project-code" value={code} maxLength={CODE_MAX} onChange={(event) => setCode(event.target.value)} />
        </Field>
        <Field id="project-name" label="Nombre" error={errors.name} className="sm:col-span-2">
          <Input id="project-name" value={name} maxLength={NAME_MAX} onChange={(event) => setName(event.target.value)} />
        </Field>
      </div>
      <Field id="project-description" label="Descripción" optional>
        <Textarea id="project-description" value={description} maxLength={DESCRIPTION_MAX} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <LookupField id="project-partner" label="Cliente" lookup={partners} value={partnerId} onChange={setPartnerId} placeholder="Buscar contacto…" />
        <LookupField id="project-manager" label="Responsable" lookup={users} value={managerUserId} onChange={setManagerUserId} placeholder="Buscar usuario…" />
        <Field id="project-budget" label="Presupuesto planificado" optional={!project} error={errors.budget}>
          <Input id="project-budget" inputMode="decimal" value={budget} onChange={(event) => setBudget(event.target.value)} />
        </Field>
        <Field
          id="project-currency"
          label="Moneda"
          optional={!project}
          error={errors.currency}
          hint={project ? "Se conserva la moneda original para que los partes sigan cuadrando." : "Vacío: se usa la moneda por defecto."}
        >
          <Input
            id="project-currency"
            value={currency}
            maxLength={CURRENCY_LENGTH}
            disabled={project !== null}
            onChange={(event) => setCurrency(event.target.value)}
          />
        </Field>
      </div>
    </FormDialog>
  );
}
