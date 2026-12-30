import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { CrmLeadService, crmLeadQueryKeys } from "../../api/services/crmLeadService";
import { CRM_QUERY_STALE_MS, CrmService, crmQueryKeys } from "../../api/services/crmService";
import { partnerLabel } from "../../api/services/partnerService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Input } from "../../components/ui/input";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import { Textarea } from "../../components/ui/textarea";
import type { CrmLeadView, CrmOpportunityDto } from "../../types/crm";
import {
  CRM_FIELD_LIMITS,
  CrmField,
  CrmFormDialog,
  CrmPartnerSelect,
  optionalText,
} from "./CrmUi";

const AMOUNT_STEP = "0.01";

type Props = {
  initialPipelineId?: number;
  /** When present, the opportunity is created by converting this lead. */
  lead?: CrmLeadView;
  onCreated?: (opportunity: CrmOpportunityDto) => void;
  onClose: () => void;
};

export function CrmOpportunityFormDialog({ initialPipelineId, lead, onCreated, onClose }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(lead?.title ?? "");
  const [partnerId, setPartnerId] = useState<number | null>(lead?.partnerId ?? null);
  const [chosenPipelineId, setChosenPipelineId] = useState<number | null>(initialPipelineId ?? null);
  const [stageId, setStageId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState(lead?.notes ?? "");

  const pipelinesQuery = useQuery({
    queryKey: crmQueryKeys.pipelines(),
    queryFn: () => CrmService.listPipelines(),
    staleTime: CRM_QUERY_STALE_MS,
  });
  const pipelines = pipelinesQuery.data ?? [];
  const pipeline = pipelines.find((p) => p.id === chosenPipelineId) ?? pipelines[0];
  const openStages = pipeline?.stages.filter((stage) => stage.outcome === "OPEN") ?? [];

  const expectedAmount = amount.trim() === "" ? null : Number(amount);
  const validAmount = expectedAmount == null || (Number.isFinite(expectedAmount) && expectedAmount >= 0);

  const mutation = useMutation({
    mutationFn: () => {
      const common = {
        pipelineId: pipeline.id,
        stageId,
        expectedAmount,
        notes: optionalText(notes),
      };
      if (lead) {
        return CrmLeadService.convert(lead.id, {
          ...common,
          notes: notes.trim(),
          opportunityName: name.trim(),
        });
      }
      return CrmService.createOpportunity({ ...common, name: name.trim(), partnerId });
    },
    onSuccess: (opportunity) => {
      toast.success(lead ? "Lead convertido en oportunidad." : "Oportunidad creada.");
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.opportunities() });
      if (lead) queryClient.invalidateQueries({ queryKey: crmLeadQueryKeys.all });
      onCreated?.(opportunity);
      onClose();
    },
  });

  const disabled = mutation.isPending;

  return (
    <CrmFormDialog
      title={lead ? "Convertir lead" : "Nueva oportunidad"}
      description={
        lead
          ? `Se creará una oportunidad para ${partnerLabel(lead)}.`
          : "La oportunidad aparecerá en el kanban del pipeline elegido."
      }
      submitLabel={lead ? "Convertir" : "Crear oportunidad"}
      errorFallback="No se pudo crear la oportunidad."
      pending={disabled}
      error={mutation.error}
      canSubmit={
        name.trim() !== "" && partnerId != null && pipeline != null && openStages.length > 0 && validAmount
      }
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      <CrmField id="crm-opp-name" label="Nombre">
        <Input
          id="crm-opp-name"
          value={name}
          maxLength={CRM_FIELD_LIMITS.title}
          onChange={(e) => setName(e.target.value)}
          disabled={disabled}
          required
        />
      </CrmField>

      {lead ? null : (
        <CrmField id="crm-opp-partner" label="Partner">
          <CrmPartnerSelect
            id="crm-opp-partner"
            value={partnerId}
            onChange={setPartnerId}
            disabled={disabled}
          />
        </CrmField>
      )}

      {pipelinesQuery.isError ? (
        <CommercialErrorState
          error={pipelinesQuery.error}
          fallback="Error al cargar pipelines."
          retrying={pipelinesQuery.isFetching}
          onRetry={() => void pipelinesQuery.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <CrmField id="crm-opp-pipeline" label="Pipeline">
            <SearchableDropdown<number>
              id="crm-opp-pipeline"
              options={pipelines.map((p) => ({ value: p.id, label: p.name, keywords: p.code }))}
              value={pipeline?.id ?? null}
              placeholder={pipelinesQuery.isLoading ? "Cargando…" : "Sin pipelines"}
              emptyText="No hay pipelines configurados."
              disabled={disabled || pipelinesQuery.isLoading}
              onValueChange={(next) => {
                if (next !== "") {
                  setChosenPipelineId(next);
                  setStageId(null);
                }
              }}
            />
          </CrmField>
          <CrmField id="crm-opp-stage" label="Etapa inicial">
            <SearchableDropdown<number>
              id="crm-opp-stage"
              options={openStages.map((s) => ({ value: s.id, label: s.name, keywords: s.code }))}
              value={stageId}
              placeholder="Etapa de entrada"
              emptyText="No hay etapas abiertas."
              clearable
              disabled={disabled || !pipeline}
              onValueChange={(next) => setStageId(next === "" ? null : next)}
            />
          </CrmField>
        </div>
      )}

      {pipelinesQuery.isSuccess && !pipeline ? (
        <p className="text-sm text-muted-foreground">
          Configura un pipeline antes de crear oportunidades.
        </p>
      ) : pipeline && openStages.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Este pipeline no tiene una etapa abierta. Agrégala en la configuración de pipelines.
        </p>
      ) : null}

      <CrmField
        id="crm-opp-amount"
        label="Ingreso esperado"
        hint="Opcional. Se registra en la moneda predeterminada del CRM."
      >
        <Input
          id="crm-opp-amount"
          type="number"
          min={0}
          step={AMOUNT_STEP}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          disabled={disabled}
        />
      </CrmField>

      <CrmField id="crm-opp-notes" label="Notas">
        <Textarea
          id="crm-opp-notes"
          value={notes}
          maxLength={CRM_FIELD_LIMITS.notes}
          onChange={(e) => setNotes(e.target.value)}
          disabled={disabled}
        />
      </CrmField>
    </CrmFormDialog>
  );
}
