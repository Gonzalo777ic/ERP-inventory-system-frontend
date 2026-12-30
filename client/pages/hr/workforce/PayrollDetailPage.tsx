import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Ban, CheckCircle2, FileText, RefreshCw, Wallet } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/api/http";
import { PayrollService, type PayrollDetail } from "@/api/services/hrPayrollService";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/pages/hr/contractUi";
import { PayrollStatusBadge } from "./PayrollPolicyPanel";
import { formatMinutes, formatPeriod, formatTotals, matches } from "./workforceFormat";
import { payslipPath, withCompany, WORKFORCE_KEYS, WORKFORCE_PATHS } from "./workforcePaths";
import { ConfirmDialog, EmptyState, Figures, PageHeader, Panel, QueryGate, SearchBox } from "./workforceUi";

type Action = "recalculate" | "confirm" | "cancel";

const ACTIONS: Record<Action, { title: string; description: string; confirm: string; done: string }> = {
  recalculate: {
    title: "Recalcular planilla",
    description: "Se generarán boletas nuevas con los sueldos, la asistencia y las ausencias actuales.",
    confirm: "Recalcular",
    done: "Planilla recalculada.",
  },
  confirm: {
    title: "Confirmar planilla",
    description: "Al confirmar, la asistencia de este mes quedará bloqueada.",
    confirm: "Confirmar",
    done: "Planilla confirmada.",
  },
  cancel: {
    title: "Anular planilla",
    description: "La planilla seguirá visible como anulada y podrás calcular una nueva para el mismo mes.",
    confirm: "Anular",
    done: "Planilla anulada.",
  },
};

export default function PayrollDetailPage() {
  const { payrollId } = useParams();
  const id = Number(payrollId);
  const valid = Number.isInteger(id) && id > 0;
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [action, setAction] = useState<Action | null>(null);

  const detail = useQuery({
    queryKey: [...WORKFORCE_KEYS.payroll, "detail", id],
    queryFn: () => PayrollService.get(id),
    enabled: valid,
  });
  const summary = detail.data?.summary;

  const transition = useMutation({
    mutationFn: ({ kind, reason }: { kind: Action; reason: string }): Promise<PayrollDetail> => {
      if (kind === "recalculate") return PayrollService.recalculate(id);
      return kind === "confirm" ? PayrollService.confirm(id) : PayrollService.cancel(id, reason);
    },
    onSuccess: (result, { kind }) => {
      toast.success(ACTIONS[kind].done);
      queryClient.setQueryData([...WORKFORCE_KEYS.payroll, "detail", id], result);
      void queryClient.invalidateQueries({ queryKey: WORKFORCE_KEYS.payroll });
      void queryClient.invalidateQueries({ queryKey: WORKFORCE_KEYS.attendance });
      setAction(null);
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo actualizar la planilla.")),
  });

  const slips = detail.data?.payslips ?? [];
  const visible = slips.filter((slip) =>
    matches(search, slip.employeeName, slip.employeeDocument, slip.departmentName, slip.roleTitle),
  );

  return (
    <div className="p-6 space-y-6">
      <Button variant="ghost" asChild>
        <Link to={withCompany(WORKFORCE_PATHS.payroll, summary?.companyId)}>
          <ArrowLeft className="h-5 w-5" />
          Volver a planillas
        </Link>
      </Button>
      <PageHeader icon={Wallet} title={summary ? `Planilla de ${formatPeriod(summary.period)}` : "Planilla"}>
        {summary && (
          <>
            <SearchBox value={search} onChange={setSearch} label="Buscar trabajador" />
            {summary.status !== "CANCELLED" && (
              <Button variant="outline" className="text-destructive" onClick={() => setAction("cancel")}>
                <Ban className="h-5 w-5" />
                Anular
              </Button>
            )}
            {summary.status === "CALCULATED" && (
              <>
                <Button variant="outline" onClick={() => setAction("recalculate")}>
                  <RefreshCw className="h-5 w-5" />
                  Recalcular
                </Button>
                <Button className="shadow-md" onClick={() => setAction("confirm")}>
                  <CheckCircle2 className="h-5 w-5" />
                  Confirmar planilla
                </Button>
              </>
            )}
          </>
        )}
      </PageHeader>

      <Panel>
        {!valid ? (
          <EmptyState>La planilla indicada no es válida.</EmptyState>
        ) : (
          <QueryGate queries={[detail]} loadingLabel="Cargando planilla…" errorTitle="No se pudo cargar la planilla">
            {summary && (
              <>
                <div className="flex flex-wrap items-center gap-3 border-b border-border p-4 text-sm">
                  <PayrollStatusBadge status={summary.status} label={summary.statusLabel} />
                  <span className="text-muted-foreground">
                    Calculada por {summary.calculatedBy} · revisión {summary.revision}
                  </span>
                  {summary.confirmedBy && (
                    <span className="text-muted-foreground">Confirmada por {summary.confirmedBy}</span>
                  )}
                  {summary.cancelReason && <span className="text-muted-foreground">Motivo: {summary.cancelReason}</span>}
                </div>
                <Figures
                  items={[
                    { label: "Boletas", value: summary.payslipCount },
                    { label: "Ingresos", value: formatTotals(summary.earnings) },
                    { label: "Descuentos", value: formatTotals(summary.deductions) },
                    { label: "Neto a pagar", value: formatTotals(summary.netPay) },
                    { label: "Aportes del empleador", value: formatTotals(summary.employerContributions) },
                  ]}
                />
              </>
            )}
            {visible.length === 0 ? (
              <EmptyState>
                {slips.length === 0 ? "Esta planilla no tiene boletas." : "Ningún trabajador coincide con la búsqueda."}
              </EmptyState>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/60 hover:bg-muted/60">
                    <TableHead>Trabajador</TableHead>
                    <TableHead className="text-right">Días pagados</TableHead>
                    <TableHead className="text-right">Tardanzas</TableHead>
                    <TableHead className="text-right">Horas extra</TableHead>
                    <TableHead className="text-right">Ingresos</TableHead>
                    <TableHead className="text-right">Descuentos</TableHead>
                    <TableHead className="text-right">Neto</TableHead>
                    <TableHead className="text-center">Boleta</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((slip) => (
                    <TableRow key={slip.id} className="transition-colors duration-150">
                      <TableCell>
                        <p className="font-medium">{slip.employeeName}</p>
                        <p className="text-xs text-muted-foreground">
                          {[slip.employeeDocument, slip.roleTitle, slip.departmentName].filter(Boolean).join(" · ")}
                        </p>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{slip.paidDays}</TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {slip.lateMinutes ? formatMinutes(slip.lateMinutes) : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {slip.overtimeMinutes ? formatMinutes(slip.overtimeMinutes) : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">{formatMoney(slip.earnings)}</TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">{formatMoney(slip.deductions)}</TableCell>
                      <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">
                        {formatMoney(slip.netPay)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button variant="ghost" size="icon" asChild>
                          <Link
                            to={payslipPath(id, slip.id)}
                            title="Ver boleta"
                            aria-label={`Ver boleta de ${slip.employeeName}`}
                          >
                            <FileText className="h-4 w-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </QueryGate>
        )}
      </Panel>

      <ConfirmDialog
        open={action != null}
        title={action ? ACTIONS[action].title : ""}
        description={action ? ACTIONS[action].description : ""}
        confirmLabel={action ? ACTIONS[action].confirm : ""}
        destructive={action === "cancel"}
        withReason={action === "cancel"}
        pending={transition.isPending}
        onConfirm={(reason) => action && transition.mutate({ kind: action, reason })}
        onClose={() => setAction(null)}
      />
    </div>
  );
}
