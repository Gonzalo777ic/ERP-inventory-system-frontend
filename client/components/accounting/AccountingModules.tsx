import { Link } from "react-router-dom";
import {
  ArrowLeftRight,
  BookMarked,
  Building,
  CalendarRange,
  Landmark,
  ListTree,
  Network,
  PiggyBank,
  Repeat,
  SlidersHorizontal,
  TableProperties,
  TrendingUp,
} from "lucide-react";
import { ACCOUNTING_PATHS } from "@/data/accountingPaths";

const MODULES = [
  { to: ACCOUNTING_PATHS.periods, title: "Periodos", description: "Apertura y cierre contable.", icon: CalendarRange },
  { to: ACCOUNTING_PATHS.accounts, title: "Plan de cuentas", description: "Cuentas imputables.", icon: ListTree },
  { to: ACCOUNTING_PATHS.trialBalance, title: "Balance de comprobación", description: "Sumas y saldos.", icon: TableProperties },
  { to: ACCOUNTING_PATHS.generalLedger, title: "Libro mayor", description: "Movimientos por cuenta.", icon: BookMarked },
  { to: ACCOUNTING_PATHS.balanceSheet, title: "Balance general", description: "Activo, pasivo y patrimonio.", icon: Landmark },
  { to: ACCOUNTING_PATHS.incomeStatement, title: "Estado de resultados", description: "Comparado con el periodo anterior.", icon: TrendingUp },
  { to: ACCOUNTING_PATHS.costCenters, title: "Centros de costo", description: "Distribución de ingresos y gastos.", icon: Network },
  { to: ACCOUNTING_PATHS.budgets, title: "Presupuestos", description: "Presupuesto frente a real.", icon: PiggyBank },
  { to: ACCOUNTING_PATHS.fixedAssets, title: "Activos fijos", description: "Registro y depreciación mensual.", icon: Building },
  { to: ACCOUNTING_PATHS.recurring, title: "Asientos recurrentes", description: "Plantillas periódicas.", icon: Repeat },
  { to: ACCOUNTING_PATHS.posting, title: "Asientos automáticos", description: "Cuentas de ventas, compras y pagos.", icon: SlidersHorizontal },
  { to: ACCOUNTING_PATHS.outbox, title: "Eventos entre servicios", description: "Estado de entrega del outbox.", icon: ArrowLeftRight },
];

export function AccountingModules() {
  return (
    <section className="space-y-3" aria-labelledby="accounting-modules">
      <h2 id="accounting-modules" className="text-xl font-bold">
        Gestión y reportes
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {MODULES.map(({ to, title, description, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="rounded-lg border border-border bg-card p-4 shadow-md transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Icon className="h-6 w-6 text-primary" aria-hidden />
            <p className="mt-2 font-semibold">{title}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
