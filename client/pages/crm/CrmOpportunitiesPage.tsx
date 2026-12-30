import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgePercent,
  CalendarCheck,
  GitBranch,
  Inbox,
  Loader2,
  Plus,
  RotateCw,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readCommercialError } from "../../api/services/commercialApi";
import {
  CRM_QUERY_STALE_MS,
  CrmService,
  crmQueryKeys,
} from "../../api/services/crmService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Button } from "../../components/ui/button";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import type { CrmOpportunityView, CrmPipelineStageDto } from "../../types/crm";
import { CrmLoseOpportunityDialog } from "./CrmLoseOpportunityDialog";
import { CrmOpportunityCard } from "./CrmOpportunityCard";
import { CrmOpportunityFormDialog } from "./CrmOpportunityFormDialog";
import { CRM_PATHS } from "./crmPaths";
import { CrmReminderBanner } from "./CrmReminders";

type MoveRequest = { opportunityId: number; stageId: number };

export default function CrmOpportunitiesPage() {
  const queryClient = useQueryClient();
  const [selectedPipelineId, setSelectedPipelineId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [opportunityToLose, setOpportunityToLose] = useState<CrmOpportunityView | null>(null);

  const pipelinesQuery = useQuery({
    queryKey: crmQueryKeys.pipelines(),
    queryFn: () => CrmService.listPipelines(),
    staleTime: CRM_QUERY_STALE_MS,
  });

  const pipelines = pipelinesQuery.data ?? [];
  const pipeline =
    pipelines.find((p) => p.id === selectedPipelineId) ?? pipelines[0];
  const pipelineId = pipeline?.id ?? 0;

  const opportunitiesQuery = useQuery({
    queryKey: crmQueryKeys.pipelineOpportunities(pipelineId),
    queryFn: () => CrmService.listOpportunities(pipelineId),
    enabled: pipeline != null,
    staleTime: CRM_QUERY_STALE_MS,
  });

  const moveMutation = useMutation({
    mutationFn: ({ opportunityId, stageId }: MoveRequest) =>
      CrmService.moveOpportunity(opportunityId, stageId),
    onSuccess: () => {
      toast.success("Oportunidad movida de etapa.");
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.opportunities() });
    },
  });

  const handleMove = (opportunity: CrmOpportunityView, stage: CrmPipelineStageDto) => {
    if (stage.outcome === "LOST") {
      moveMutation.reset();
      setOpportunityToLose(opportunity);
      return;
    }
    moveMutation.mutate({ opportunityId: opportunity.id, stageId: stage.id });
  };

  const stages = pipeline?.stages ?? [];
  const opportunities = opportunitiesQuery.data ?? [];
  const isLoading = pipelinesQuery.isLoading || opportunitiesQuery.isLoading;
  const failedQuery = pipelinesQuery.isError
    ? pipelinesQuery
    : opportunitiesQuery.isError
      ? opportunitiesQuery
      : null;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <BadgePercent className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">CRM</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            {pipeline
              ? `Kanban de oportunidades · ${pipeline.name}`
              : "Kanban de oportunidades. Las etapas salen del pipeline configurado."}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          {pipelines.length > 1 ? (
            <div className="w-full sm:w-64">
              <SearchableDropdown<number>
                options={pipelines.map((p) => ({ value: p.id, label: p.name, keywords: p.code }))}
                value={pipelineId}
                aria-label="Pipeline"
                onValueChange={(value) => {
                  if (value !== "") {
                    moveMutation.reset();
                    setSelectedPipelineId(value);
                  }
                }}
              />
            </div>
          ) : null}
          <Button asChild variant="outline" className="gap-2">
            <Link to={CRM_PATHS.leads}>
              <Inbox className="h-5 w-5" />
              Leads
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link to={CRM_PATHS.tasks}>
              <CalendarCheck className="h-5 w-5" />
              Tareas de hoy
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link to={CRM_PATHS.forecast}>
              <TrendingUp className="h-5 w-5" />
              Pronóstico
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link to={CRM_PATHS.pipelines}>
              <GitBranch className="h-5 w-5" />
              Pipelines
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link to="/sales">
              <ShoppingBag className="h-5 w-5" />
              Ir a Ventas
            </Link>
          </Button>
          <Button
            className="shadow-md gap-2"
            disabled={!pipeline}
            onClick={() => setCreating(true)}
          >
            <Plus className="h-5 w-5" />
            Nueva oportunidad
          </Button>
        </div>
      </div>

      <CrmReminderBanner />

      {moveMutation.isError && moveMutation.variables ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-destructive">
            {readCommercialError(moveMutation.error, "No se pudo mover la oportunidad.")}
          </p>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => moveMutation.reset()}>
              Descartar
            </Button>
            <Button
              variant="outline"
              onClick={() => moveMutation.mutate(moveMutation.variables)}
            >
              <RotateCw className="h-5 w-5" />
              Reintentar
            </Button>
          </div>
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex items-center justify-center py-10 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-3">Cargando pipeline…</span>
        </div>
      ) : failedQuery ? (
        <CommercialErrorState
          error={failedQuery.error}
          fallback="Error al cargar el CRM."
          retrying={failedQuery.isFetching}
          onRetry={() => void failedQuery.refetch()}
        />
      ) : !pipeline ? (
        <p className="text-center py-10 text-muted-foreground">
          No hay pipelines configurados.{" "}
          <Link to={CRM_PATHS.pipelines} className="text-primary hover:underline">
            Configurar pipelines
          </Link>
        </p>
      ) : stages.length === 0 ? (
        <p className="text-center py-10 text-muted-foreground">
          No hay etapas activas en el pipeline.{" "}
          <Link to={CRM_PATHS.pipelines} className="text-primary hover:underline">
            Configurar etapas
          </Link>
        </p>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2">
          {stages.map((stage) => {
            const columnOpps = opportunities.filter(
              (o) => o.stageId === stage.id,
            );
            return (
              <section
                key={stage.id}
                className="min-w-[260px] max-w-[280px] flex-1 space-y-3"
                aria-label={`Etapa ${stage.name}`}
              >
                <header className="rounded-lg border border-border bg-muted/60 px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold">{stage.name}</h2>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {columnOpps.length}
                    </span>
                  </div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {stage.code} · {stage.probability} %
                  </p>
                </header>

                <div className="space-y-3 min-h-[120px]">
                  {columnOpps.length === 0 ? (
                    <p className="text-center py-6 text-xs text-muted-foreground">
                      Sin oportunidades
                    </p>
                  ) : (
                    columnOpps.map((opportunity) => (
                      <CrmOpportunityCard
                        key={opportunity.id}
                        opportunity={opportunity}
                        stages={stages}
                        moving={moveMutation.isPending}
                        onMove={handleMove}
                      />
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {creating && pipeline ? (
        <CrmOpportunityFormDialog
          initialPipelineId={pipeline.id}
          onCreated={(opportunity) => setSelectedPipelineId(opportunity.pipelineId)}
          onClose={() => setCreating(false)}
        />
      ) : null}

      {opportunityToLose ? (
        <CrmLoseOpportunityDialog
          opportunity={opportunityToLose}
          onClose={() => setOpportunityToLose(null)}
        />
      ) : null}
    </div>
  );
}
