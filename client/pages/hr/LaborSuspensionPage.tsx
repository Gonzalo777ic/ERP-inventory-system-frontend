import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { EmployeeService } from "@/api/services/employeeService";
import { LegalEntityService } from "@/api/services/legalEntityService";
import {
  SuspensionService,
  readSuspensionError,
} from "@/api/services/suspensionService";
import { Button } from "@/components/ui/button";
import { ApprovalsLink, absenceSavedMessage } from "@/pages/hr/workforce/AbsenceStatusBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  SearchableDropdown,
  type SearchableOption,
} from "@/components/ui/searchable-dropdown";

export default function LaborSuspensionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const companyFromQuery = searchParams.get("companyId");

  const [legalEntityId, setLegalEntityId] = useState<number | null>(
    companyFromQuery ? Number(companyFromQuery) : null
  );
  const [employeeId, setEmployeeId] = useState<number | "">("");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [observations, setObservations] = useState("");

  const entitiesQuery = useQuery({
    queryKey: ["legal-entities"],
    queryFn: LegalEntityService.getAll,
  });
  const entities = entitiesQuery.data ?? [];
  const activeEntityId = legalEntityId ?? entities[0]?.id ?? null;

  useEffect(() => {
    if (legalEntityId == null && entities[0]?.id != null) {
      setLegalEntityId(entities[0].id);
    }
  }, [entities, legalEntityId]);

  const employeesQuery = useQuery({
    queryKey: ["hr-employees", activeEntityId],
    queryFn: () => EmployeeService.list(activeEntityId as number),
    enabled: activeEntityId != null,
  });
  const employees = employeesQuery.data ?? [];

  const employeeOptions: SearchableOption<number>[] = useMemo(
    () =>
      employees.map((employee) => ({
        value: employee.id,
        label: `${employee.surnames}, ${employee.givenNames}`,
        keywords: `${employee.documentNumber} ${employee.displayName}`,
      })),
    [employees]
  );

  const saveMutation = useMutation({
    mutationFn: () =>
      SuspensionService.createLaborSuspension({
        employeeId: employeeId as number,
        startsOn,
        endsOn,
        documentNumber: documentNumber.trim() || undefined,
        observations: observations.trim(),
      }),
    onSuccess: (saved) => {
      toast.success(absenceSavedMessage("Suspensión laboral registrada.", saved.status));
      navigate("/hr/suspensions");
    },
    onError: (error: unknown) => {
      toast.error(readSuspensionError(error, "No se pudo grabar la suspensión."));
    },
  });

  const canSave =
    typeof employeeId === "number" &&
    startsOn &&
    endsOn &&
    endsOn >= startsOn &&
    observations.trim().length > 0 &&
    !saveMutation.isPending;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold">Nueva suspensión</h1>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            to="/hr/suspensions"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors duration-150"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al listado
          </Link>
          <ApprovalsLink companyId={activeEntityId} />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-6 shadow-sm space-y-5 max-w-3xl">
        <div className="space-y-2">
          <Label>
            Empleado <span className="text-destructive">*</span>
          </Label>
          <SearchableDropdown
            options={employeeOptions}
            value={employeeId}
            onValueChange={(value) => setEmployeeId(value === "" ? "" : Number(value))}
            placeholder="Selecciona empleado"
            searchPlaceholder="Buscar por nombre o documento…"
            aria-label="Empleado"
          />
        </div>

        <div className="space-y-2">
          <Label>
            Tipo de suspensión <span className="text-destructive">*</span>
          </Label>
          <Input value="SUSPENSIÓN LABORAL" readOnly disabled />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>
              Desde <span className="text-destructive">*</span>
            </Label>
            <Input
              type="date"
              value={startsOn}
              onChange={(event) => setStartsOn(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>
              Hasta <span className="text-destructive">*</span>
            </Label>
            <Input
              type="date"
              value={endsOn}
              onChange={(event) => setEndsOn(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Documento</Label>
          <Input
            value={documentNumber}
            onChange={(event) => setDocumentNumber(event.target.value)}
            placeholder="Opcional"
          />
        </div>

        <div className="space-y-2">
          <Label>
            Observaciones <span className="text-destructive">*</span>
          </Label>
          <Textarea
            value={observations}
            onChange={(event) => setObservations(event.target.value)}
            rows={3}
          />
        </div>

        <Button disabled={!canSave} onClick={() => saveMutation.mutate()}>
          {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Grabar
        </Button>
      </div>
    </div>
  );
}
