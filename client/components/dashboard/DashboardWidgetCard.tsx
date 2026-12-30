import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { internalRoute } from "@/api/serviceClient";
import type { DashboardItem, DashboardKpi } from "@/api/services/dashboardKpiService";
import { cn } from "@/lib/utils";
import { DashboardSeries } from "./DashboardSeries";
import { formatKpiCount, formatKpiValue, widgetView } from "./dashboardWidgets";

export type WidgetState = { status: "loading" } | { status: "error" } | { status: "ready"; kpi: DashboardKpi | undefined };

export function DashboardWidgetCard({ code, title, state }: { code: string; title: string; state: WidgetState }) {
  const view = widgetView(code);
  const Icon = view.icon;
  const wide = view.series === "line" || view.series === "bar";

  return (
    <section
      className={cn("min-w-0 space-y-4 rounded-lg border border-border bg-card p-4 shadow-md", wide && "md:col-span-2")}
      aria-label={title}
      aria-busy={state.status === "loading"}
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
        {title}
      </h2>
      {state.status === "loading" ? (
        <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden /> Cargando…
        </div>
      ) : state.status === "error" ? (
        <Message>No se pudo cargar este indicador.</Message>
      ) : !state.kpi ? (
        <Message>Este indicador no está disponible.</Message>
      ) : (
        <WidgetBody kpi={state.kpi} title={title} />
      )}
    </section>
  );
}

function Message({ children }: { children: ReactNode }) {
  return <p className="py-4 text-center text-sm text-muted-foreground">{children}</p>;
}

function WidgetBody({ kpi, title }: { kpi: DashboardKpi; title: string }) {
  const view = widgetView(kpi.code);
  const series = kpi.series ?? [];
  const items = kpi.items ?? [];
  const expectsDetail = Boolean(view.series || view.items);

  return (
    <>
      <div className="space-y-1">
        <p className="break-words text-2xl font-bold tracking-tight tabular-nums">{formatKpiValue(kpi.value, kpi.currency)}</p>
        {view.count && kpi.count != null ? (
          <p className="text-sm tabular-nums text-muted-foreground">{formatKpiCount(kpi.count, view.count)}</p>
        ) : null}
      </div>
      {series.length > 0 ? <DashboardSeries points={series} currency={kpi.currency} view={view} title={title} /> : null}
      {items.length > 0 ? (
        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-muted-foreground">{view.items ?? "Detalle"}</h3>
          <ul className="divide-y divide-border">
            {items.map((item, index) => (
              <li key={`${item.id}-${index}`}>
                <ItemRow item={item} currency={kpi.currency} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {expectsDetail && series.length === 0 && items.length === 0 ? <Message>Sin datos para mostrar.</Message> : null}
    </>
  );
}

function ItemRow({ item, currency }: { item: DashboardItem; currency: string | null }) {
  const route = internalRoute(item.link);
  const content = (
    <>
      <span className="min-w-0 truncate font-medium" title={item.label}>
        {item.label}
      </span>
      <span className="whitespace-nowrap text-right font-bold tabular-nums">{formatKpiValue(item.value, currency)}</span>
    </>
  );
  const className = "flex items-center justify-between gap-3 px-1 py-2 text-sm";
  return route ? (
    <Link
      to={route}
      className={cn(
        className,
        "rounded-sm transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
