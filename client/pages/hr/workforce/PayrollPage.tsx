import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, Eye, Wallet } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/api/http";
import { PayrollService } from "@/api/services/hrPayrollService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import PayrollPolicyPanel, { PayrollStatusBadge } from "./PayrollPolicyPanel";
import { currentPeriod, formatPeriod, formatTotals } from "./workforceFormat";
import { payrollDetailPath, WORKFORCE_KEYS } from "./workforcePaths";
import { CompanyPicker, ConfirmDialog, EmptyState, PageHeader, Panel, QueryGate, useCompany } from "./workforceUi";

export default function PayrollPage() {
  const scope = useCompany();
  const { companyId } = scope;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState(currentPeriod());
  const [asking, setAsking] = useState(false);

  const runs = useQuery({
    queryKey: [...WORKFORCE_KEYS.payroll, "list", companyId],
    queryFn: () => PayrollService.list(companyId as number),
    enabled: companyId != null,
  });

  const calculate = useMutation({
    mutationFn: () => PayrollService.calculate(companyId as number, period),
    onSuccess: (detail) => {
      toast.success("Planilla calculada.");
      void queryClient.invalidateQueries({ queryKey: WORKFORCE_KEYS.payroll });
      navigate(payrollDetailPath(detail.summary.id));
    },
    onError: (error) => {
      setAsking(false);
      toast.error(readApiError(error, "No se pudo calcular la planilla."));
    },
  });

  const rows = runs.data ?? [];

  return (
    <div className="p-6 space-y-6">
      <PageHeader icon={Wallet} title="Planilla">
        <CompanyPicker scope={scope} />
        <Input
          type="month"
          aria-label="Mes a calcular"
          className="w-full sm:w-44"
          value={period}
          max={currentPeriod()}
          onChange={(event) => event.target.value && setPeriod(event.target.value)}
        />
        <Button className="shadow-md" disabled={companyId == null} onClick={() => setAsking(true)}>
          <Calculator className="h-5 w-5" />
          Calcular planilla
        </Button>
      </PageHeader>

      <Panel>
        <QueryGate
          scope={scope}
          queries={[runs]}
          loadingLabel="Cargando planillas…"
          errorTitle="No se pudieron cargar las planillas"
        >
          {rows.length === 0 ? (
            <EmptyState>Aún no hay planillas calculadas para esta empresa.</EmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead>Periodo</TableHead>
                  <TableHead className="text-right">Boletas</TableHead>
                  <TableHead className="text-right">Ingresos</TableHead>
                  <TableHead className="text-right">Descuentos</TableHead>
                  <TableHead className="text-right">Neto</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((run) => (
                  <TableRow key={run.id} className="transition-colors duration-150">
                    <TableCell>
                      <p className="font-medium">{formatPeriod(run.period)}</p>
                      <p className="text-xs text-muted-foreground">
                        N.º {run.id} · {run.calculatedBy}
                      </p>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{run.payslipCount}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatTotals(run.earnings)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatTotals(run.deductions)}</TableCell>
                    <TableCell className="text-right font-bold tabular-nums">{formatTotals(run.netPay)}</TableCell>
                    <TableCell>
                      <PayrollStatusBadge status={run.status} label={run.statusLabel} />
                    </TableCell>
                    <TableCell className="text-center">
                      <Button variant="ghost" size="icon" asChild>
                        <Link
                          to={payrollDetailPath(run.id)}
                          title="Ver planilla"
                          aria-label={`Ver planilla de ${formatPeriod(run.period)}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </QueryGate>
      </Panel>

      <PayrollPolicyPanel />

      <ConfirmDialog
        open={asking}
        title="Calcular planilla"
        description={`Se calculará ${formatPeriod(period)} para ${scope.company?.legalName ?? "la empresa"} con los sueldos, la asistencia y las ausencias registradas.`}
        confirmLabel="Calcular"
        destructive={false}
        pending={calculate.isPending}
        onConfirm={() => calculate.mutate()}
        onClose={() => setAsking(false)}
      />
    </div>
  );
}
