import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FileText, Printer } from "lucide-react";
import { PayrollService, type PayslipSection } from "@/api/services/hrPayrollService";
import { LegalEntityService } from "@/api/services/legalEntityService";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/pages/hr/contractUi";
import { PayrollStatusBadge } from "./PayrollPolicyPanel";
import { formatMinutes, formatPeriod } from "./workforceFormat";
import { payrollDetailPath, WORKFORCE_KEYS } from "./workforcePaths";
import { EmptyState, PageHeader, Panel, QueryGate } from "./workforceUi";
import "./payslipPrint.css";

const DARK_CLASS = "dark";

/** Imprime siempre con los tokens del tema claro. */
function useLightPrint() {
  useEffect(() => {
    const root = document.documentElement;
    let wasDark = false;
    const before = () => {
      wasDark = root.classList.contains(DARK_CLASS);
      root.classList.remove(DARK_CLASS);
    };
    const after = () => {
      if (wasDark) root.classList.add(DARK_CLASS);
      wasDark = false;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
      after();
    };
  }, []);
}

export default function PayslipPage() {
  useLightPrint();
  const params = useParams();
  const payrollId = Number(params.payrollId);
  const payslipId = Number(params.payslipId);
  const valid = Number.isInteger(payrollId) && payrollId > 0 && Number.isInteger(payslipId) && payslipId > 0;

  const slipQuery = useQuery({
    queryKey: [...WORKFORCE_KEYS.payroll, "payslip", payrollId, payslipId],
    queryFn: () => PayrollService.payslip(payrollId, payslipId),
    enabled: valid,
  });
  const entities = useQuery({ queryKey: ["legal-entities"], queryFn: LegalEntityService.getAll });
  const slip = slipQuery.data;
  const company = entities.data?.find((entity) => entity.id === slip?.companyId);

  return (
    <div className="p-6 space-y-6">
      <Button variant="ghost" asChild className="print:hidden">
        <Link to={payrollDetailPath(payrollId)}>
          <ArrowLeft className="h-5 w-5" />
          Volver a la planilla
        </Link>
      </Button>
      <PageHeader icon={FileText} title="Boleta de pago">
        <Button className="shadow-md" disabled={!slip || !entities.isSuccess} onClick={() => window.print()}>
          <Printer className="h-5 w-5" />
          Imprimir boleta
        </Button>
      </PageHeader>

      {!valid ? (
        <Panel>
          <EmptyState>La boleta indicada no es válida.</EmptyState>
        </Panel>
      ) : !slip || !entities.isSuccess ? (
        <Panel>
          <QueryGate
            queries={[slipQuery, entities]}
            loadingLabel="Cargando boleta…"
            errorTitle="No se pudo cargar la boleta"
          >
            <EmptyState>No se encontró la boleta.</EmptyState>
          </QueryGate>
        </Panel>
      ) : (
        <article className="hr-payslip mx-auto max-w-4xl space-y-6 rounded-lg border border-border bg-card p-8 text-card-foreground shadow-xl">
          <header className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row print:flex-row">
            <div>
              <p className="text-xl font-bold">{company?.legalName ?? `Empresa ${slip.companyId}`}</p>
              {company?.taxId && <p className="text-sm text-muted-foreground">RUC {company.taxId}</p>}
              {company?.address && <p className="text-sm text-muted-foreground">{company.address}</p>}
            </div>
            <div className="space-y-1 sm:text-right print:text-right">
              <p className="text-lg font-bold">Boleta de pago interna</p>
              <p className="text-sm">{formatPeriod(slip.period)}</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                Planilla {slip.payrollId} · Boleta {slip.row.id}
              </p>
              {slip.status !== "CONFIRMED" && <PayrollStatusBadge status={slip.status} label={slip.statusLabel} />}
            </div>
          </header>

          <section>
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3 print:grid-cols-3">
              <Fact label="Trabajador" value={slip.row.employeeName} />
              <Fact label="Documento" value={slip.row.employeeDocument} />
              <Fact label="Puesto" value={slip.row.roleTitle} />
              <Fact label="Departamento" value={slip.row.departmentName} />
              <Fact label="Grupo de planilla" value={slip.row.payrollGroup} />
              <Fact label="Sueldo mensual" value={formatMoney(slip.row.salary)} />
            </dl>
          </section>

          <section>
            <dl className="grid grid-cols-2 gap-3 rounded-md bg-muted/60 p-3 text-sm sm:grid-cols-4 print:grid-cols-4">
              <Fact label="Días pagados" value={slip.row.paidDays} />
              <Fact label="Días asistidos" value={slip.row.attendedDays} />
              <Fact label="Ausencias con goce" value={slip.row.paidLeaveDays} />
              <Fact label="Ausencias sin goce" value={slip.row.unpaidLeaveDays} />
              <Fact label="Tiempo trabajado" value={formatMinutes(slip.row.workedMinutes)} />
              <Fact label="Tardanzas" value={formatMinutes(slip.row.lateMinutes)} />
              <Fact label="Horas extra" value={formatMinutes(slip.row.overtimeMinutes)} />
            </dl>
          </section>

          <div className="grid gap-6 md:grid-cols-2 print:grid-cols-2">
            {slip.sections
              .filter((section) => section.kind !== "EMPLOYER")
              .map((section) => (
                <SectionTable key={section.kind} section={section} />
              ))}
          </div>

          <div className="flex items-center justify-between rounded-md border border-border px-4 py-3">
            <span className="font-semibold">Neto a pagar</span>
            <span className="text-2xl font-bold tabular-nums">{formatMoney(slip.row.netPay)}</span>
          </div>

          {slip.sections
            .filter((section) => section.kind === "EMPLOYER" && section.lines.length > 0)
            .map((section) => (
              <SectionTable key={section.kind} section={section} />
            ))}

          <footer className="grid grid-cols-2 gap-12 pt-16 text-center text-sm text-muted-foreground">
            <p className="border-t border-foreground pt-2">Empleador</p>
            <p className="border-t border-foreground pt-2">Trabajador</p>
          </footer>
          <p className="text-center text-xs text-muted-foreground">
            Documento de cálculo interno. No reemplaza la boleta de pago oficial.
          </p>
        </article>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value ?? "—"}</dd>
    </div>
  );
}

function SectionTable({ section }: { section: PayslipSection }) {
  return (
    <section className="space-y-2">
      <h2 className="font-bold">{section.label}</h2>
      <table className="w-full text-sm">
        <tbody>
          {section.lines.length === 0 && (
            <tr>
              <td colSpan={2} className="py-2 text-muted-foreground">Sin conceptos.</td>
            </tr>
          )}
          {section.lines.map((line) => (
            <tr key={line.concept} className="border-b border-border align-top">
              <td className="py-2 pr-3">
                <p>{line.label}</p>
                {line.detail && <p className="text-xs text-muted-foreground">{line.detail}</p>}
              </td>
              <td className="whitespace-nowrap py-2 text-right tabular-nums">{formatMoney(line.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className="py-2 text-left font-semibold">Total</th>
            <td className="whitespace-nowrap py-2 text-right font-bold tabular-nums">{formatMoney(section.total)}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
