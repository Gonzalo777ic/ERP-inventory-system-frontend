import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp } from "lucide-react";
import { CrmPipelineService, crmForecastQueryKey } from "../../api/services/crmPipelineService";
import { CRM_QUERY_STALE_MS, CrmService, crmQueryKeys } from "../../api/services/crmService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { formatCurrency } from "../../utils/format";
import { CRM_PATHS } from "./crmPaths";
import { CrmLoading, CrmPageHeader } from "./CrmUi";

export default function CrmForecastPage() {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const pipelinesQuery = useQuery({
    queryKey: crmQueryKeys.pipelines(),
    queryFn: () => CrmService.listPipelines(),
    staleTime: CRM_QUERY_STALE_MS,
  });
  const pipelines = pipelinesQuery.data ?? [];
  const pipeline = pipelines.find((p) => p.id === selectedId) ?? pipelines[0];
  const pipelineId = pipeline?.id ?? 0;

  const forecastQuery = useQuery({
    queryKey: crmForecastQueryKey(pipelineId),
    queryFn: () => CrmPipelineService.forecast(pipelineId),
    enabled: pipeline != null,
    staleTime: CRM_QUERY_STALE_MS,
  });

  const failedQuery = pipelinesQuery.isError
    ? pipelinesQuery
    : forecastQuery.isError
      ? forecastQuery
      : null;
  const forecast = forecastQuery.data;

  return (
    <div className="p-6 space-y-6">
      <CrmPageHeader
        icon={TrendingUp}
        title="Pronóstico de ventas"
        subtitle="Ingreso esperado de las oportunidades abiertas ponderado por la probabilidad de su etapa."
        actions={
          pipelines.length > 0 ? (
            <div className="w-full sm:w-64">
              <SearchableDropdown<number>
                options={pipelines.map((p) => ({ value: p.id, label: p.name, keywords: p.code }))}
                value={pipelineId}
                aria-label="Pipeline"
                onValueChange={(next) => {
                  if (next !== "") setSelectedId(next);
                }}
              />
            </div>
          ) : null
        }
      />

      {pipelinesQuery.isLoading || forecastQuery.isLoading ? (
        <CrmLoading label="Calculando pronóstico…" />
      ) : failedQuery ? (
        <CommercialErrorState
          error={failedQuery.error}
          fallback="Error al cargar el pronóstico."
          retrying={failedQuery.isFetching}
          onRetry={() => void failedQuery.refetch()}
        />
      ) : !forecast ? (
        <p className="text-center py-10 text-muted-foreground">
          No hay pipelines configurados.{" "}
          <Link to={CRM_PATHS.pipelines} className="text-primary hover:underline">
            Configurar pipelines
          </Link>
        </p>
      ) : (
        <>
          {forecast.totals.length === 0 ? (
            <p className="text-center py-10 text-muted-foreground">
              Este pipeline no tiene oportunidades abiertas.
            </p>
          ) : (
            forecast.totals.map((total) => (
              <div key={total.currency} className="grid gap-4 md:grid-cols-3">
                <Summary label="Oportunidades abiertas" value={String(total.opportunityCount)} />
                <Summary
                  label="Ingreso esperado"
                  value={formatCurrency(total.expectedAmount, total.currency)}
                />
                <Summary
                  label="Pronóstico ponderado"
                  value={formatCurrency(total.weightedAmount, total.currency)}
                />
              </div>
            ))
          )}

          <div className="rounded-lg bg-card shadow-xl overflow-hidden border border-border">
            {forecast.stages.length === 0 ? (
              <p className="text-center py-10 text-muted-foreground">
                Este pipeline no tiene etapas abiertas.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/60 hover:bg-muted/60">
                    <TableHead>Etapa</TableHead>
                    <TableHead className="text-right">Probabilidad</TableHead>
                    <TableHead className="text-right">Oportunidades</TableHead>
                    <TableHead className="text-right">Esperado</TableHead>
                    <TableHead className="text-right">Ponderado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {forecast.stages.map((line) => (
                    <TableRow
                      key={`${line.stageId}-${line.currency}`}
                      className="transition-colors duration-150"
                    >
                      <TableCell className="font-medium">{line.stageName}</TableCell>
                      <TableCell className="text-right tabular-nums">{line.probability} %</TableCell>
                      <TableCell className="text-right tabular-nums">{line.opportunityCount}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCurrency(line.expectedAmount, line.currency)}
                      </TableCell>
                      <TableCell className="font-bold text-right tabular-nums">
                        {formatCurrency(line.weightedAmount, line.currency)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Las probabilidades se editan en{" "}
            <Link to={CRM_PATHS.pipelines} className="text-primary hover:underline">
              la configuración de pipelines
            </Link>
            .
          </p>
        </>
      )}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-md space-y-1">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
