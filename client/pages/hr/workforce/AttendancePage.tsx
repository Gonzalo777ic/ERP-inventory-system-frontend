import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, Clock, LogIn, LogOut } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/api/http";
import { AttendanceService, type AttendanceEntry, type AttendanceStatus } from "@/api/services/hrAttendanceService";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/pages/hr/contractUi";
import { CheckInForm, CheckOutForm } from "./CheckInForm";
import { clockOf, currentPeriod, formatMinutes } from "./workforceFormat";
import { WORKFORCE_KEYS } from "./workforcePaths";
import {
  CompanyPicker,
  ConfirmDialog,
  employeeOptions,
  EmptyState,
  Figures,
  PageHeader,
  Panel,
  QueryGate,
  useCompany,
  useEmployees,
} from "./workforceUi";

const STATUS_VARIANT: Record<AttendanceStatus, BadgeProps["variant"]> = {
  OPEN: "info",
  CLOSED: "success",
  CANCELLED: "danger",
};

export default function AttendancePage() {
  const scope = useCompany();
  const { companyId } = scope;
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState(currentPeriod());
  const [filter, setFilter] = useState<{ companyId: number | null; employeeId: number | null }>({
    companyId: null,
    employeeId: null,
  });
  const employeeId = filter.companyId === companyId ? filter.employeeId : null;
  const [creating, setCreating] = useState(false);
  const [closing, setClosing] = useState<AttendanceEntry | null>(null);
  const [cancelling, setCancelling] = useState<AttendanceEntry | null>(null);

  const employees = useEmployees(companyId);
  const policy = useQuery({ queryKey: WORKFORCE_KEYS.attendancePolicy, queryFn: AttendanceService.policy });
  const month = useQuery({
    queryKey: [...WORKFORCE_KEYS.attendance, companyId, period, employeeId],
    queryFn: () => AttendanceService.month(companyId as number, period, employeeId),
    enabled: companyId != null && Boolean(period),
  });
  const data = month.data;
  const locked = data?.locked ?? false;

  const refresh = () => queryClient.invalidateQueries({ queryKey: WORKFORCE_KEYS.attendance });
  const cancel = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => AttendanceService.cancel(id, reason),
    onSuccess: () => {
      toast.success("Asistencia anulada.");
      setCancelling(null);
      void refresh();
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo anular la asistencia.")),
  });

  const saved = (entry: AttendanceEntry) => {
    setCreating(false);
    setClosing(null);
    setPeriod(entry.workDate.slice(0, 7));
    void refresh();
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader icon={Clock} title="Asistencia">
        <CompanyPicker scope={scope} />
        <Input
          type="month"
          aria-label="Mes"
          className="w-full sm:w-44"
          value={period}
          max={currentPeriod()}
          onChange={(event) => event.target.value && setPeriod(event.target.value)}
        />
        <div className="w-full sm:w-64">
          <SearchableDropdown<number>
            options={employeeOptions(employees.data)}
            value={employeeId}
            onValueChange={(value) => setFilter({ companyId, employeeId: value === "" ? null : Number(value) })}
            placeholder="Todos los trabajadores"
            searchPlaceholder="Nombre o documento"
            emptyText="No hay trabajadores que coincidan."
            aria-label="Filtrar por trabajador"
            clearable
          />
        </div>
        <Button
          className="shadow-md"
          disabled={companyId == null || !policy.data || !employees.data?.length || locked}
          onClick={() => setCreating(true)}
        >
          <LogIn className="h-5 w-5" />
          Registrar entrada
        </Button>
      </PageHeader>

      {locked && (
        <p className="rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
          La planilla de este mes está confirmada. Anúlala para modificar la asistencia.
        </p>
      )}

      <Panel>
        <QueryGate
          scope={scope}
          queries={[month, employees, policy]}
          loadingLabel="Cargando asistencia…"
          errorTitle="No se pudo cargar la asistencia"
        >
          {data && (
            <Figures
              items={[
                { label: "Jornadas cerradas", value: data.totals.attendedDays },
                { label: "Sin salida", value: data.totals.openDays },
                { label: "Tiempo trabajado", value: formatMinutes(data.totals.workedMinutes) },
                { label: "Tardanzas", value: formatMinutes(data.totals.lateMinutes) },
                { label: "Horas extra", value: formatMinutes(data.totals.overtimeMinutes) },
              ]}
            />
          )}
          {!data || data.entries.length === 0 ? (
            <EmptyState>
              {employees.data?.length
                ? "No hay asistencia registrada en este mes."
                : "Esta empresa aún no tiene trabajadores vigentes."}
            </EmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead>Fecha</TableHead>
                  <TableHead>Trabajador</TableHead>
                  <TableHead>Horario</TableHead>
                  <TableHead>Entrada</TableHead>
                  <TableHead>Salida</TableHead>
                  <TableHead className="text-right">Trabajado</TableHead>
                  <TableHead className="text-right">Tardanza</TableHead>
                  <TableHead className="text-right">Horas extra</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.entries.map((entry) => (
                  <TableRow key={entry.id} className="transition-colors duration-150">
                    <TableCell className="font-medium tabular-nums">{formatDate(entry.workDate)}</TableCell>
                    <TableCell>
                      <p>{entry.employeeName}</p>
                      <p className="text-xs text-muted-foreground">{entry.employeeDocument}</p>
                      {(entry.cancelReason || entry.note) && (
                        <p className="text-xs text-muted-foreground">{entry.cancelReason ?? entry.note}</p>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                      {clockOf(entry.scheduledStart)}–{clockOf(entry.scheduledEnd)}
                    </TableCell>
                    <TableCell className="tabular-nums">{clockOf(entry.checkedInAt)}</TableCell>
                    <TableCell className="tabular-nums">{clockOf(entry.checkedOutAt)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {entry.checkedOutAt ? formatMinutes(entry.workedMinutes) : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {entry.lateMinutes > 0 ? <Badge variant="warning">{formatMinutes(entry.lateMinutes)}</Badge> : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {entry.overtimeMinutes > 0 ? formatMinutes(entry.overtimeMinutes) : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[entry.status]}>{entry.statusLabel}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        {entry.status === "OPEN" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Registrar salida"
                            aria-label={`Registrar salida de ${entry.employeeName}`}
                            disabled={locked}
                            onClick={() => setClosing(entry)}
                          >
                            <LogOut className="h-4 w-4" />
                          </Button>
                        )}
                        {entry.status !== "CANCELLED" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Anular"
                            aria-label={`Anular asistencia de ${entry.employeeName}`}
                            className="text-destructive hover:text-destructive"
                            disabled={locked}
                            onClick={() => setCancelling(entry)}
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </QueryGate>
      </Panel>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-xl sm:rounded-xl">
          <DialogHeader>
            <DialogTitle>Registrar entrada</DialogTitle>
            <DialogDescription>La tardanza y las horas extra se calculan al guardar.</DialogDescription>
          </DialogHeader>
          {creating && policy.data && (
            <CheckInForm
              employees={employees.data ?? []}
              policy={policy.data}
              defaultEmployeeId={employeeId}
              onSaved={saved}
              onClose={() => setCreating(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={closing != null} onOpenChange={(open) => !open && setClosing(null)}>
        <DialogContent className="rounded-xl sm:rounded-xl">
          <DialogHeader>
            <DialogTitle>Registrar salida</DialogTitle>
            <DialogDescription>
              {closing?.employeeName} · {formatDate(closing?.workDate)}
            </DialogDescription>
          </DialogHeader>
          {closing && (
            <CheckOutForm key={closing.id} entry={closing} onSaved={saved} onClose={() => setClosing(null)} />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={cancelling != null}
        title="Anular asistencia"
        description={`La asistencia de ${cancelling?.employeeName ?? ""} del ${formatDate(
          cancelling?.workDate,
        )} seguirá visible como anulada y no se usará en la planilla.`}
        confirmLabel="Anular"
        withReason
        pending={cancel.isPending}
        onConfirm={(reason) => cancelling && cancel.mutate({ id: cancelling.id, reason })}
        onClose={() => setCancelling(null)}
      />
    </div>
  );
}
