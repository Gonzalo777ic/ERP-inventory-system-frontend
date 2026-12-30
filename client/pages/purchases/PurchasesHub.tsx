import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  BarChart3,
  CheckSquare,
  ClipboardList,
  FileSignature,
  FileText,
  GitCompareArrows,
  Loader2,
  PackageCheck,
  Receipt,
  Undo2,
} from "lucide-react";
import { ProcurementService } from "@/api/services/procurement";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import { ErrorState } from "@/components/compras/DocumentScreen";
import { Button } from "@/components/ui/button";
import { PROCUREMENT_PATHS } from "./procurementPaths";

const PIPELINE_STALE_MS = 30_000;

export default function PurchasesHub() {
  const { data: counts, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ["procurement-pipeline"],
    queryFn: () => ProcurementService.pipelineCounts(),
    staleTime: PIPELINE_STALE_MS,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-6 h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Cargando Compras…</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Compras</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Requerimientos → cotizaciones por proveedor → comparativo → orden de
            compra → recepción / facturación.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" asChild>
            <Link to="/compras/requerimientos">
              <ClipboardList className="mr-2 h-4 w-4" />
              Requerimientos
            </Link>
          </Button>
          <Button asChild className="shadow-md">
            <Link to="/purchases/quotation-compare">
              <GitCompareArrows className="mr-2 h-4 w-4" />
              Comparativo
            </Link>
          </Button>
        </div>
      </div>

      <ComprasSubNav />

      <div className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        <div className="border-b border-border bg-muted/50 px-4 py-3">
          <h2 className="text-2xl font-bold flex items-center gap-3">
            <PackageCheck className="h-6 w-6 text-primary" />
            Resumen
          </h2>
        </div>
        {isError ? (
          <ErrorState
            error={error}
            fallback="No se pudo cargar el resumen de compras."
            retrying={isFetching}
            onRetry={() => refetch()}
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-border">
            <SummaryCell label="Cotizaciones abiertas" value={counts?.rfqOpen ?? 0} />
            <SummaryCell label="OC activas" value={counts?.ordersOpen ?? 0} />
            <SummaryCell
              label="Por recibir"
              value={counts?.toReceive ?? 0}
              emphasize
            />
            <SummaryCell label="OC cerradas" value={counts?.closed ?? 0} />
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <QuickLink
          to="/compras/requerimientos"
          title="Requerimientos"
          description="Solicitudes internas que se traducen en cotizaciones."
          icon={ClipboardList}
        />
        <QuickLink
          to="/quotations"
          title="Cotizaciones"
          description="Ofertas de proveedores vinculadas a un requerimiento."
          icon={FileText}
        />
        <QuickLink
          to="/purchases/orders"
          title="Órdenes de compra"
          description="Documento formal para recepción e ingreso de productos."
          icon={PackageCheck}
        />
        <QuickLink
          to="/compras/facturas-proveedor"
          title="Facturas de proveedor"
          description="Comprobantes de proveedores por contabilizar y pagar."
          icon={Receipt}
        />
        <QuickLink
          to="/compras/devoluciones-proveedor"
          title="Devoluciones a proveedor"
          description="Salida de mercadería devuelta sobre una orden de compra."
          icon={Undo2}
        />
        <QuickLink
          to="/compras/acuerdos-marco"
          title="Acuerdos marco"
          description="Precios pactados por proveedor y periodo."
          icon={FileSignature}
        />
        <QuickLink
          to={PROCUREMENT_PATHS.approvals}
          title="Aprobaciones"
          description="Órdenes pendientes de aprobación según su monto."
          icon={CheckSquare}
        />
        <QuickLink
          to={PROCUREMENT_PATHS.report}
          title="Reporte de compras"
          description="Compras por proveedor, categoría y periodo."
          icon={BarChart3}
        />
      </div>
    </div>
  );
}

function QuickLink({
  to,
  title,
  description,
  icon: Icon,
}: {
  to: string;
  title: string;
  description: string;
  icon: typeof ClipboardList;
}) {
  return (
    <Link
      to={to}
      className="rounded-lg border border-border bg-card p-5 shadow-xl transition-colors duration-150 hover:bg-muted/60 hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Icon className="h-5 w-5" />
        </span>
        <h2 className="text-lg font-bold">{title}</h2>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{description}</p>
    </Link>
  );
}

function SummaryCell({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: number;
  emphasize?: boolean;
}) {
  return (
    <div className="p-4 text-center">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={`mt-1 text-2xl font-bold ${emphasize ? "text-primary" : "text-foreground"}`}
      >
        {value}
      </p>
    </div>
  );
}
