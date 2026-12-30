import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { LayoutDashboard, Loader2, RotateCcw, Settings2 } from "lucide-react";
import { SERVICE_LABELS, type ServiceSource } from "@/api/serviceClient";
import {
  DashboardKpiService,
  dashboardKpiKeys,
  sourceOfWidget,
  widgetsFor,
} from "@/api/services/dashboardKpiService";
import {
  DASHBOARD_SETTINGS_PATH,
  DashboardLayoutService,
  dashboardLayoutKeys,
  orderedWidgetCodes,
} from "@/api/services/dashboardLayoutService";
import { DashboardWidgetCard, type WidgetState } from "@/components/dashboard/DashboardWidgetCard";
import { widgetView } from "@/components/dashboard/dashboardWidgets";
import { PermissionGuard } from "@/components/PermissionGuard";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/hooks/useAccess";
import { useActiveCompany } from "@/hooks/useActiveCompany";

const CATALOG_STALE_MS = 5 * 60 * 1000;
const KPI_STALE_MS = 60_000;

function useServiceKpis(source: ServiceSource, codes: string[]) {
  const requested = widgetsFor(source, codes);
  const query = useQuery({
    queryKey: dashboardKpiKeys.widgets(source, requested),
    queryFn: () => DashboardKpiService.kpis(source, requested),
    enabled: requested.length > 0,
    staleTime: KPI_STALE_MS,
    retry: false,
  });
  return { source, query, active: requested.length > 0 };
}

export default function Dashboard() {
  const { companyId, company } = useActiveCompany();
  const layoutQuery = useQuery({
    queryKey: dashboardLayoutKeys.current,
    queryFn: DashboardLayoutService.current,
    enabled: companyId != null,
  });
  const catalogQuery = useQuery({
    queryKey: dashboardLayoutKeys.widgets,
    queryFn: DashboardLayoutService.widgets,
    staleTime: CATALOG_STALE_MS,
    retry: false,
  });

  const codes = useMemo(() => [...new Set(orderedWidgetCodes(layoutQuery.data?.widgets ?? []))], [layoutQuery.data]);
  const labels = useMemo(
    () => new Map((catalogQuery.data ?? []).map((option) => [option.code, option.label])),
    [catalogQuery.data],
  );
  const services = {
    commercial: useServiceKpis("commercial", codes),
    inventory: useServiceKpis("inventory", codes),
  };
  const active = Object.values(services).filter((service) => service.active);
  const refreshing = active.some(({ query }) => query.isFetching);

  const stateOf = (code: string): WidgetState => {
    const source = sourceOfWidget(code);
    if (!source) return { status: "ready", kpi: undefined };
    const { query } = services[source];
    if (query.data) return { status: "ready", kpi: query.data.find((kpi) => kpi.code === code) };
    return query.isError ? { status: "error" } : { status: "loading" };
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <LayoutDashboard className="h-6 w-6 text-primary" aria-hidden />
            <h1 className="text-3xl font-bold tracking-tight">Panel general</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Indicadores configurados para tu rol{company ? ` en ${company.legalName}` : ""}.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {active.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              disabled={refreshing}
              onClick={() => active.forEach(({ query }) => void query.refetch())}
            >
              {refreshing ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              ) : (
                <RotateCcw className="h-5 w-5" aria-hidden />
              )}
              Actualizar
            </Button>
          ) : null}
          <PermissionGuard permission={PERMISSIONS.dashboardWrite}>
            <Button asChild>
              <Link to={DASHBOARD_SETTINGS_PATH}>
                <Settings2 className="h-5 w-5" aria-hidden />
                Configurar tablero
              </Link>
            </Button>
          </PermissionGuard>
        </div>
      </div>

      {companyId == null ? (
        <EmptyDashboard message="Necesitas una compañía activa para ver el tablero." />
      ) : layoutQuery.isLoading ? (
        <div className="flex items-center justify-center gap-3 py-16 text-muted-foreground" role="status">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden /> Cargando tablero…
        </div>
      ) : layoutQuery.isError ? (
        <QueryErrorState
          title="No se pudo cargar la configuración del tablero."
          error={layoutQuery.error}
          retrying={layoutQuery.isFetching}
          onRetry={() => void layoutQuery.refetch()}
        />
      ) : codes.length === 0 ? (
        <EmptyDashboard message="Tu rol no tiene indicadores configurados en el tablero." />
      ) : (
        <>
          {active
            .filter(({ query }) => query.isError)
            .map(({ source, query }) => (
              <QueryErrorState
                key={source}
                title={`No se pudieron cargar los indicadores de ${SERVICE_LABELS[source]}.`}
                error={query.error}
                retrying={query.isFetching}
                onRetry={() => void query.refetch()}
              />
            ))}
          <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
            {codes.map((code) => (
              <DashboardWidgetCard
                key={code}
                code={code}
                title={labels.get(code) ?? widgetView(code).label}
                state={stateOf(code)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function EmptyDashboard({ message }: { message: string }) {
  return <p className="rounded-lg border border-border bg-card py-10 text-center text-muted-foreground">{message}</p>;
}
