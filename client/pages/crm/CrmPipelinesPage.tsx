import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Archive, GitBranch, Layers, Pencil, Plus } from "lucide-react";
import { CRM_QUERY_STALE_MS, CrmService, crmQueryKeys } from "../../api/services/crmService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { cn } from "../../lib/utils";
import {
  CRM_OPPORTUNITY_STATUS_BADGE,
  CRM_STAGE_OUTCOME_LABELS,
  type CrmPipelineDto,
  type CrmPipelineStageDto,
} from "../../types/crm";
import {
  CrmPipelineFormDialog,
  CrmPipelineRetireDialog,
  CrmStageFormDialog,
} from "./CrmPipelineDialogs";
import { CrmLoading, CrmPageHeader } from "./CrmUi";

type PipelineDialog =
  | { kind: "pipeline"; pipeline?: CrmPipelineDto }
  | { kind: "stage"; pipelineId: number; stage?: CrmPipelineStageDto }
  | { kind: "retire"; pipeline: CrmPipelineDto; stage?: CrmPipelineStageDto };

export default function CrmPipelinesPage() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [dialog, setDialog] = useState<PipelineDialog | null>(null);
  const closeDialog = () => setDialog(null);

  const pipelinesQuery = useQuery({
    queryKey: crmQueryKeys.pipelines(),
    queryFn: () => CrmService.listPipelines(),
    staleTime: CRM_QUERY_STALE_MS,
  });
  const pipelines = pipelinesQuery.data ?? [];
  const selected = pipelines.find((p) => p.id === selectedId) ?? pipelines[0];

  return (
    <div className="p-6 space-y-6">
      <CrmPageHeader
        icon={GitBranch}
        title="Pipelines"
        subtitle="Configura los procesos comerciales y sus etapas."
        actions={
          <Button className="shadow-md gap-2" onClick={() => setDialog({ kind: "pipeline" })}>
            <Plus className="h-5 w-5" />
            Nuevo pipeline
          </Button>
        }
      />

      {pipelinesQuery.isLoading ? (
        <CrmLoading label="Cargando pipelines…" />
      ) : pipelinesQuery.isError ? (
        <CommercialErrorState
          error={pipelinesQuery.error}
          fallback="Error al cargar pipelines."
          retrying={pipelinesQuery.isFetching}
          onRetry={() => void pipelinesQuery.refetch()}
        />
      ) : !selected ? (
        <p className="text-center py-10 text-muted-foreground">
          No hay pipelines configurados. Crea uno para empezar a usar el kanban.
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <nav
            aria-label="Pipelines"
            className="self-start rounded-lg border border-border bg-card p-2 shadow-xl space-y-2"
          >
            {pipelines.map((pipeline) => (
              <button
                key={pipeline.id}
                type="button"
                aria-current={pipeline.id === selected.id}
                onClick={() => setSelectedId(pipeline.id)}
                className={cn(
                  "w-full rounded-md px-3 py-2 text-left text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  pipeline.id === selected.id
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted",
                )}
              >
                <span className="block font-medium">{pipeline.name}</span>
                <span className="block text-xs opacity-80">{pipeline.code}</span>
              </button>
            ))}
          </nav>

          <section className="min-w-0 rounded-lg border border-border bg-card shadow-xl overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-border p-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <Layers className="h-6 w-6 text-primary" />
                  <h2 className="text-2xl font-bold">{selected.name}</h2>
                </div>
                <p className="text-sm text-muted-foreground">
                  {selected.description ?? "Sin descripción."}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => setDialog({ kind: "pipeline", pipeline: selected })}>
                  <Pencil className="h-5 w-5" />
                  Editar
                </Button>
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDialog({ kind: "retire", pipeline: selected })}
                >
                  <Archive className="h-5 w-5" />
                  Dar de baja
                </Button>
                <Button onClick={() => setDialog({ kind: "stage", pipelineId: selected.id })}>
                  <Plus className="h-5 w-5" />
                  Nueva etapa
                </Button>
              </div>
            </div>

            {selected.stages.length === 0 ? (
              <p className="text-center py-10 text-muted-foreground">
                Este pipeline no tiene etapas. Agrega al menos una etapa abierta.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/60 hover:bg-muted/60">
                    <TableHead className="text-right">Orden</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Etapa</TableHead>
                    <TableHead>Resultado</TableHead>
                    <TableHead className="text-right">Probabilidad</TableHead>
                    <TableHead className="text-center">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selected.stages.map((stage) => (
                    <TableRow key={stage.id} className="transition-colors duration-150">
                      <TableCell className="text-right tabular-nums">{stage.sequenceNo}</TableCell>
                      <TableCell className="font-medium">{stage.code}</TableCell>
                      <TableCell>{stage.name}</TableCell>
                      <TableCell>
                        <Badge variant={CRM_OPPORTUNITY_STATUS_BADGE[stage.outcome]}>
                          {CRM_STAGE_OUTCOME_LABELS[stage.outcome]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{stage.probability} %</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Editar etapa"
                            aria-label={`Editar etapa ${stage.name}`}
                            onClick={() =>
                              setDialog({ kind: "stage", pipelineId: selected.id, stage })
                            }
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Dar de baja"
                            aria-label={`Dar de baja etapa ${stage.name}`}
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDialog({ kind: "retire", pipeline: selected, stage })}
                          >
                            <Archive className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        </div>
      )}

      {dialog?.kind === "pipeline" ? (
        <CrmPipelineFormDialog
          pipeline={dialog.pipeline}
          onSaved={(pipeline) => setSelectedId(pipeline.id)}
          onClose={closeDialog}
        />
      ) : null}
      {dialog?.kind === "stage" ? (
        <CrmStageFormDialog
          pipelineId={dialog.pipelineId}
          stage={dialog.stage}
          onClose={closeDialog}
        />
      ) : null}
      {dialog?.kind === "retire" ? (
        <CrmPipelineRetireDialog
          pipeline={dialog.pipeline}
          stage={dialog.stage}
          onClose={closeDialog}
        />
      ) : null}
    </div>
  );
}
