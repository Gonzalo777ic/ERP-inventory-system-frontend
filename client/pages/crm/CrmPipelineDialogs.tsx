import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import {
  CrmPipelineService,
  crmStageOutcomesQueryKey,
} from "../../api/services/crmPipelineService";
import { CRM_QUERY_STALE_MS, crmQueryKeys } from "../../api/services/crmService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Input } from "../../components/ui/input";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import { Textarea } from "../../components/ui/textarea";
import {
  CRM_STAGE_OUTCOME_LABELS,
  type CrmPipelineDto,
  type CrmPipelineStageDto,
  type CrmStageOutcome,
} from "../../types/crm";
import {
  CRM_FIELD_LIMITS,
  CrmField,
  CrmFormDialog,
  CrmRetireDialog,
  optionalText,
} from "./CrmUi";

const MIN_PROBABILITY = 0;
const MAX_PROBABILITY = 100;

export function CrmPipelineFormDialog({
  pipeline,
  onSaved,
  onClose,
}: {
  pipeline?: CrmPipelineDto;
  onSaved: (pipeline: CrmPipelineDto) => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState(pipeline?.code ?? "");
  const [name, setName] = useState(pipeline?.name ?? "");
  const [description, setDescription] = useState(pipeline?.description ?? "");

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        code: code.trim(),
        name: name.trim(),
        description: optionalText(description),
      };
      return pipeline
        ? CrmPipelineService.update(pipeline.id, payload)
        : CrmPipelineService.create(payload);
    },
    onSuccess: (saved) => {
      toast.success(pipeline ? "Pipeline actualizado." : "Pipeline creado. Agrega sus etapas.");
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.pipelines() });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.opportunities() });
      onSaved(saved);
      onClose();
    },
  });
  const disabled = mutation.isPending;

  return (
    <CrmFormDialog
      title={pipeline ? "Editar pipeline" : "Nuevo pipeline"}
      description="Identificación del proceso comercial."
      submitLabel={pipeline ? "Guardar cambios" : "Crear pipeline"}
      errorFallback="No se pudo guardar el pipeline."
      pending={disabled}
      error={mutation.error}
      canSubmit={code.trim() !== "" && name.trim() !== ""}
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CrmField id="crm-pipeline-code" label="Código">
          <Input
            id="crm-pipeline-code"
            value={code}
            maxLength={CRM_FIELD_LIMITS.code}
            onChange={(e) => setCode(e.target.value)}
            disabled={disabled}
            required
          />
        </CrmField>
        <CrmField id="crm-pipeline-name" label="Nombre">
          <Input
            id="crm-pipeline-name"
            value={name}
            maxLength={CRM_FIELD_LIMITS.pipelineName}
            onChange={(e) => setName(e.target.value)}
            disabled={disabled}
            required
          />
        </CrmField>
      </div>
      <CrmField id="crm-pipeline-description" label="Descripción">
        <Textarea
          id="crm-pipeline-description"
          value={description}
          maxLength={CRM_FIELD_LIMITS.description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={disabled}
        />
      </CrmField>
    </CrmFormDialog>
  );
}

export function CrmStageFormDialog({
  pipelineId,
  stage,
  onClose,
}: {
  pipelineId: number;
  stage?: CrmPipelineStageDto;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState(stage?.code ?? "");
  const [name, setName] = useState(stage?.name ?? "");
  const [sequence, setSequence] = useState(stage ? String(stage.sequenceNo) : "");
  const [outcome, setOutcome] = useState<CrmStageOutcome | null>(stage?.outcome ?? null);
  const [probability, setProbability] = useState(
    stage?.outcome === "OPEN" ? String(stage.probability) : "",
  );
  const terminal = outcome != null && outcome !== "OPEN";
  const probabilityValue = probability.trim() === "" ? null : Number(probability);
  const validProbability =
    terminal ||
    (probabilityValue != null &&
      Number.isInteger(probabilityValue) &&
      probabilityValue >= MIN_PROBABILITY &&
      probabilityValue <= MAX_PROBABILITY);

  const outcomesQuery = useQuery({
    queryKey: crmStageOutcomesQueryKey,
    queryFn: () => CrmPipelineService.listStageOutcomes(),
    staleTime: CRM_QUERY_STALE_MS,
  });

  const sequenceNo = sequence.trim() === "" ? null : Number(sequence);
  const validSequence = sequenceNo == null || (Number.isInteger(sequenceNo) && sequenceNo >= 0);

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        code: code.trim(),
        name: name.trim(),
        sequenceNo,
        outcome,
        probability: terminal ? null : probabilityValue,
      };
      return stage
        ? CrmPipelineService.updateStage(pipelineId, stage.id, payload)
        : CrmPipelineService.addStage(pipelineId, payload);
    },
    onSuccess: () => {
      toast.success(stage ? "Etapa actualizada." : "Etapa creada.");
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.pipelines() });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.opportunities() });
      onClose();
    },
  });
  const disabled = mutation.isPending;

  return (
    <CrmFormDialog
      title={stage ? "Editar etapa" : "Nueva etapa"}
      description="Las etapas definen las columnas del kanban."
      submitLabel={stage ? "Guardar cambios" : "Crear etapa"}
      errorFallback="No se pudo guardar la etapa."
      pending={disabled}
      error={mutation.error}
      canSubmit={
        code.trim() !== "" && name.trim() !== "" && outcome != null && validSequence && validProbability
      }
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CrmField id="crm-stage-code" label="Código">
          <Input
            id="crm-stage-code"
            value={code}
            maxLength={CRM_FIELD_LIMITS.code}
            onChange={(e) => setCode(e.target.value)}
            disabled={disabled}
            required
          />
        </CrmField>
        <CrmField id="crm-stage-name" label="Nombre">
          <Input
            id="crm-stage-name"
            value={name}
            maxLength={CRM_FIELD_LIMITS.pipelineName}
            onChange={(e) => setName(e.target.value)}
            disabled={disabled}
            required
          />
        </CrmField>
        <CrmField
          id="crm-stage-sequence"
          label="Orden"
          hint={stage ? "Vacío conserva el orden actual." : "Vacío la coloca al final."}
        >
          <Input
            id="crm-stage-sequence"
            type="number"
            min={0}
            step={1}
            value={sequence}
            onChange={(e) => setSequence(e.target.value)}
            disabled={disabled}
          />
        </CrmField>
        <CrmField id="crm-stage-outcome" label="Resultado">
          {outcomesQuery.isError ? (
            <CommercialErrorState
              error={outcomesQuery.error}
              fallback="Error al cargar resultados."
              retrying={outcomesQuery.isFetching}
              onRetry={() => void outcomesQuery.refetch()}
            />
          ) : (
            <SearchableDropdown<string>
              id="crm-stage-outcome"
              options={(outcomesQuery.data ?? []).map((item) => ({
                value: item.key,
                label: CRM_STAGE_OUTCOME_LABELS[item.key as CrmStageOutcome] ?? item.label,
                keywords: item.key,
              }))}
              value={outcome}
              placeholder={outcomesQuery.isLoading ? "Cargando…" : "Selecciona un resultado"}
              disabled={disabled || outcomesQuery.isLoading}
              onValueChange={(next) => setOutcome(next === "" ? null : (next as CrmStageOutcome))}
            />
          )}
        </CrmField>
      </div>
      <CrmField
        id="crm-stage-probability"
        label="Probabilidad de cierre (%)"
        hint={
          terminal
            ? "Las etapas ganadas valen 100 % y las perdidas 0 %."
            : "Se usa para ponderar el pronóstico de ventas."
        }
      >
        <Input
          id="crm-stage-probability"
          type="number"
          min={MIN_PROBABILITY}
          max={MAX_PROBABILITY}
          step={1}
          value={terminal ? (outcome === "WON" ? MAX_PROBABILITY : MIN_PROBABILITY) : probability}
          onChange={(e) => setProbability(e.target.value)}
          disabled={disabled || terminal}
          required={!terminal}
        />
      </CrmField>
    </CrmFormDialog>
  );
}

export function CrmPipelineRetireDialog({
  pipeline,
  stage,
  onClose,
}: {
  pipeline: CrmPipelineDto;
  stage?: CrmPipelineStageDto;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const name = stage?.name ?? pipeline.name;
  const mutation = useMutation({
    mutationFn: () =>
      stage
        ? CrmPipelineService.retireStage(pipeline.id, stage.id)
        : CrmPipelineService.retire(pipeline.id),
    onSuccess: () => {
      toast.success(`«${name}» dado de baja. El histórico se conserva.`);
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.pipelines() });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.opportunities() });
      onClose();
    },
  });

  return (
    <CrmRetireDialog
      name={name}
      warning={
        stage
          ? "Solo se puede dar de baja una etapa sin oportunidades abiertas."
          : "Solo se puede dar de baja un pipeline sin oportunidades abiertas. También se darán de baja sus etapas."
      }
      pending={mutation.isPending}
      error={mutation.error}
      onConfirm={() => mutation.mutate()}
      onClose={onClose}
    />
  );
}
