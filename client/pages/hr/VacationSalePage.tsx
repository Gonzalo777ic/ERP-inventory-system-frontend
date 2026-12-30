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
import {
  SearchableDropdown,
  type SearchableOption,
} from "@/components/ui/searchable-dropdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Label } from "@/components/ui/label";

export default function VacationSalePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const companyFromQuery = searchParams.get("companyId");
  const employeeFromQuery = searchParams.get("employeeId");

  const [legalEntityId, setLegalEntityId] = useState<number | null>(
    companyFromQuery ? Number(companyFromQuery) : null
  );
  const [employeeId, setEmployeeId] = useState<number | "">(
    employeeFromQuery ? Number(employeeFromQuery) : ""
  );
  const [vacationPeriod, setVacationPeriod] = useState("");
  const [referenceDate, setReferenceDate] = useState("");
  const [daysToPay, setDaysToPay] = useState("0");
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

  const selectedEmployee = employees.find((item) => item.id === employeeId) ?? null;

  const periodsQuery = useQuery({
    queryKey: ["hr-vacation-periods", employeeId, referenceDate],
    queryFn: () =>
      SuspensionService.vacationPeriods(
        employeeId as number,
        referenceDate || undefined
      ),
    enabled: typeof employeeId === "number",
  });

  const periods = periodsQuery.data ?? [];

  useEffect(() => {
    if (!vacationPeriod && periods.length > 0) {
      setVacationPeriod(periods[periods.length - 1].period);
    }
  }, [periods, vacationPeriod]);

  const saleEnd =
    referenceDate && Number(daysToPay) > 0
      ? addDaysInclusive(referenceDate, Number(daysToPay))
      : "";

  const saveMutation = useMutation({
    mutationFn: () =>
      SuspensionService.createVacationSale({
        employeeId: employeeId as number,
        vacationPeriod,
        referenceDate,
        daysToPay: Number(daysToPay),
        documentNumber: documentNumber.trim() || undefined,
        observations: observations.trim(),
      }),
    onSuccess: (saved) => {
      toast.success(absenceSavedMessage("Venta de vacaciones registrada.", saved.status));
      navigate("/hr/suspensions");
    },
    onError: (error: unknown) => {
      toast.error(readSuspensionError(error, "No se pudo grabar la venta."));
    },
  });

  const canSave =
    typeof employeeId === "number" &&
    vacationPeriod &&
    referenceDate &&
    Number(daysToPay) > 0 &&
    observations.trim().length > 0 &&
    !saveMutation.isPending;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold">Nueva suspensión vacacional</h1>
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
            onValueChange={(value) => {
              setEmployeeId(value === "" ? "" : Number(value));
              setVacationPeriod("");
            }}
            placeholder="Selecciona empleado"
            searchPlaceholder="Buscar por nombre o documento…"
            aria-label="Empleado"
          />
          {selectedEmployee ? (
            <p className="text-xs text-muted-foreground">
              Documento {selectedEmployee.documentNumber}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>
            Tipo de suspensión <span className="text-destructive">*</span>
          </Label>
          <Input value="VENTA DE VACACIONES" readOnly disabled />
        </div>

        <div className="space-y-2">
          <Label>
            Periodo vacacional <span className="text-destructive">*</span>
          </Label>
          {periodsQuery.isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando saldos…
            </div>
          ) : typeof employeeId !== "number" ? (
            <p className="text-sm text-muted-foreground">Elige un empleado para ver el saldo.</p>
          ) : periods.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin periodos disponibles.</p>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Selecciona</TableHead>
                    <TableHead>Periodo</TableHead>
                    <TableHead className="text-right">Saldo días</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {periods.map((period) => (
                    <TableRow key={period.period}>
                      <TableCell>
                        <input
                          type="radio"
                          name="vacation-period"
                          checked={vacationPeriod === period.period}
                          onChange={() => setVacationPeriod(period.period)}
                          aria-label={`Periodo ${period.period}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{period.period}</TableCell>
                      <TableCell className="text-right font-bold">
                        {period.remainingDays}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>
              Fecha de referencia <span className="text-destructive">*</span>
            </Label>
            <Input
              type="date"
              value={referenceDate}
              onChange={(event) => setReferenceDate(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>
              Días a pagar <span className="text-destructive">*</span>
            </Label>
            <Input
              type="number"
              min={1}
              value={daysToPay}
              onChange={(event) => setDaysToPay(event.target.value)}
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Inicio real</Label>
            <Input type="date" value={referenceDate} disabled />
          </div>
          <div className="space-y-2">
            <Label>Fin real</Label>
            <Input type="date" value={saleEnd} disabled />
          </div>
        </div>

        <Button disabled={!canSave} onClick={() => saveMutation.mutate()}>
          {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Grabar
        </Button>
      </div>
    </div>
  );
}

/** Fin inclusivo a partir de la fecha de referencia y la cantidad de días. */
function addDaysInclusive(isoDate: string, days: number): string {
  const base = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(base.getTime()) || days <= 0) return "";
  base.setDate(base.getDate() + (days - 1));
  const year = base.getFullYear();
  const month = String(base.getMonth() + 1).padStart(2, "0");
  const day = String(base.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
