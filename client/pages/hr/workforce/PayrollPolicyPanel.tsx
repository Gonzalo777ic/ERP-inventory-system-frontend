import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { PayrollService, type PayrollStatus } from "@/api/services/hrPayrollService";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { formatMoney } from "@/pages/hr/contractUi";
import { formatMinutes, formatRate } from "./workforceFormat";
import { WORKFORCE_KEYS } from "./workforcePaths";
import { Panel, QueryGate } from "./workforceUi";

const STATUS_VARIANT: Record<PayrollStatus, BadgeProps["variant"]> = {
  CALCULATED: "warning",
  CONFIRMED: "success",
  CANCELLED: "danger",
};

export function PayrollStatusBadge({ status, label }: { status: PayrollStatus; label: string }) {
  return <Badge variant={STATUS_VARIANT[status]}>{label}</Badge>;
}

export default function PayrollPolicyPanel() {
  const query = useQuery({ queryKey: WORKFORCE_KEYS.payrollPolicy, queryFn: PayrollService.policy });
  const policy = query.data;
  return (
    <Panel>
      <div className="flex items-center gap-3 border-b border-border p-4">
        <SlidersHorizontal className="h-6 w-6 text-primary" aria-hidden />
        <h2 className="text-2xl font-bold">Política de cálculo</h2>
      </div>
      <QueryGate queries={[query]} loadingLabel="Cargando política…" errorTitle="No se pudo cargar la política">
        {policy && (
          <dl className="grid gap-4 p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <Item label="Base mensual" value={`${policy.daysPerMonth} días de ${policy.hoursPerDay} h`} />
            <Item
              label="Horas extra"
              value={`Primeros ${formatMinutes(policy.firstOvertimeTierMinutes)} ×${policy.firstOvertimeFactor}; resto ×${policy.secondOvertimeFactor}`}
            />
            <Item
              label="Aporte pensionario"
              value={policy.pensionRates.map((rate) => `${rate.label} ${formatRate(rate.rate)}`).join(" · ")}
            />
            <Item label="Salud del empleador" value={formatRate(policy.healthContributionRate)} />
            <Item
              label="Asignación familiar"
              value={`${formatRate(policy.familyAllowanceRate)} de ${formatMoney(policy.minimumWage)}`}
            />
            <Item label="Ausencias descontadas" value={policy.unpaidAbsences.join(", ") || "Ninguna"} />
            <Item label="Tardanzas" value={policy.deductLateness ? "Se descuentan" : "No se descuentan"} />
            <Item
              label="Días sin registro"
              value={policy.deductUnrecordedWorkdays ? "Se descuentan" : "No se descuentan"}
            />
          </dl>
        )}
      </QueryGate>
    </Panel>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
