import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Archive, ArrowLeft, Pencil, Plus, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { HelpdeskService, type Sla, type SlaRequest } from "@/api/services/helpdeskService";
import { HELPDESK_KEY } from "./helpdeskPresentation";
import {
  formatHours,
  LIST_PAGE_SIZE,
  LIST_STALE_MS,
  matchesQuery,
  numberText,
  OPERATIONS_PATHS,
  optionalNumber,
  optionalText,
} from "./operationsFormat";
import { useAction } from "./operationsLookups";
import { Field, FormDialog, PageHeader, Pager, Panel, QueryBoundary, RETIRE_NOTICE, RowAction, SearchBox, useConfirm } from "./operationsUi";

const CODE_MAX = 64;
const NAME_MAX = 120;
const DESCRIPTION_MAX = 400;

type Errors = Partial<Record<"code" | "name" | "response" | "resolution", string>>;

const hoursError = (text: string, required: boolean) => {
  if (!text.trim()) return required ? "Indica las horas." : undefined;
  const value = optionalNumber(text);
  return value === null || !Number.isInteger(value) || value <= 0 ? "Indica un número entero de horas mayor que cero." : undefined;
};

function SlaDialog({ sla, onClose }: { sla: Sla | null; onClose: () => void }) {
  const [code, setCode] = useState(sla?.code ?? "");
  const [name, setName] = useState(sla?.name ?? "");
  const [description, setDescription] = useState(sla?.description ?? "");
  const [response, setResponse] = useState(numberText(sla?.responseHours));
  const [resolution, setResolution] = useState(numberText(sla?.resolutionHours));
  const [errors, setErrors] = useState<Errors>({});

  const save = useAction(
    (request: SlaRequest) => (sla ? HelpdeskService.updateSla(sla.id, request) : HelpdeskService.createSla(request)),
    {
      invalidate: HELPDESK_KEY,
      success: sla ? "SLA actualizado." : "SLA creado.",
      failure: "No se pudo guardar el SLA.",
      onDone: onClose,
    },
  );

  const submit = () => {
    const next: Errors = {
      code: code.trim() ? undefined : "Escribe un código.",
      name: name.trim() ? undefined : "Escribe un nombre.",
      response: hoursError(response, sla !== null),
      resolution: hoursError(resolution, sla !== null),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    save.mutate({
      code: code.trim(),
      name: name.trim(),
      description: optionalText(description),
      responseHours: optionalNumber(response),
      resolutionHours: optionalNumber(resolution),
    });
  };

  const hint = sla ? undefined : "Vacío: se usa el valor por defecto.";

  return (
    <FormDialog
      title={sla ? `Editar SLA ${sla.code}` : "Nuevo SLA"}
      description="Los cambios se aplican a los tickets que se creen o reasignen a este SLA."
      submitLabel={sla ? "Guardar cambios" : "Crear SLA"}
      pending={save.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field id="sla-code" label="Código" error={errors.code}>
        <Input id="sla-code" value={code} maxLength={CODE_MAX} onChange={(event) => setCode(event.target.value)} />
      </Field>
      <Field id="sla-name" label="Nombre" error={errors.name}>
        <Input id="sla-name" value={name} maxLength={NAME_MAX} onChange={(event) => setName(event.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="sla-response" label="Horas de respuesta" optional={!sla} error={errors.response} hint={hint}>
          <Input id="sla-response" inputMode="numeric" value={response} onChange={(event) => setResponse(event.target.value)} />
        </Field>
        <Field id="sla-resolution" label="Horas de resolución" optional={!sla} error={errors.resolution} hint={hint}>
          <Input id="sla-resolution" inputMode="numeric" value={resolution} onChange={(event) => setResolution(event.target.value)} />
        </Field>
      </div>
      <Field id="sla-description" label="Descripción" optional>
        <Textarea id="sla-description" value={description} maxLength={DESCRIPTION_MAX} onChange={(event) => setDescription(event.target.value)} />
      </Field>
    </FormDialog>
  );
}

export default function SlaConfigPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<{ sla: Sla | null } | null>(null);
  const slas = useQuery({
    queryKey: [...HELPDESK_KEY, "slas", page],
    queryFn: () => HelpdeskService.listSlas({ page, size: LIST_PAGE_SIZE, sort: "code,asc" }),
    staleTime: LIST_STALE_MS,
  });
  const retire = useAction(HelpdeskService.retireSla, {
    invalidate: HELPDESK_KEY,
    success: "SLA dado de baja.",
    failure: "No se pudo dar de baja el SLA.",
  });
  const { ask, dialog } = useConfirm();
  const content = slas.data?.content ?? [];
  const rows = content.filter((sla) => matchesQuery(search, [sla.code, sla.name, sla.description]));

  return (
    <div className="space-y-6 p-6">
      <PageHeader icon={Timer} title="Configuración de SLA" description="Plazos de primera respuesta y resolución para los tickets.">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar SLA" />
        <Button variant="outline" asChild>
          <Link to={OPERATIONS_PATHS.helpdesk}>
            <ArrowLeft className="h-5 w-5" />
            Ir a la bandeja
          </Link>
        </Button>
        <Button className="shadow-md" onClick={() => setEditing({ sla: null })}>
          <Plus className="h-5 w-5" />
          Nuevo SLA
        </Button>
      </PageHeader>

      <Panel>
        <QueryBoundary
          query={slas}
          loading="Cargando SLA..."
          failure="No se pudieron cargar los SLA."
          isEmpty={rows.length === 0}
          empty={content.length ? "Ningún SLA coincide con la búsqueda." : "Aún no hay SLA configurados. Los tickets usan los plazos por defecto."}
        >
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Respuesta</TableHead>
                <TableHead className="text-right">Resolución</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((sla) => (
                <TableRow key={sla.id} className="transition-colors duration-150">
                  <TableCell className="font-medium">{sla.code}</TableCell>
                  <TableCell>{sla.name}</TableCell>
                  <TableCell className="text-muted-foreground">{sla.description ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatHours(sla.responseHours)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatHours(sla.resolutionHours)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <RowAction icon={Pencil} label={`Editar SLA ${sla.code}`} onClick={() => setEditing({ sla })} />
                    <RowAction
                      icon={Archive}
                      label={`Dar de baja SLA ${sla.code}`}
                      onClick={() =>
                        ask({
                          title: `Dar de baja ${sla.code}`,
                          description: `${RETIRE_NOTICE} Los tickets existentes conservan sus plazos.`,
                          confirmLabel: "Dar de baja",
                          destructive: true,
                          run: () => retire.mutateAsync(sla.id),
                        })
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryBoundary>
      </Panel>
      {slas.data ? (
        <Pager page={page} totalPages={slas.data.totalPages} totalElements={slas.data.totalElements} onChange={setPage} />
      ) : null}

      {editing ? <SlaDialog sla={editing.sla} onClose={() => setEditing(null)} /> : null}
      {dialog}
    </div>
  );
}
