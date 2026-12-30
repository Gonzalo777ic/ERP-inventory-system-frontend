import { Link } from "react-router-dom";
import { partnerLabel } from "../../api/services/partnerService";
import { Badge } from "../../components/ui/badge";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import {
  CRM_OPPORTUNITY_STATUS_BADGE,
  CRM_OPPORTUNITY_STATUS_LABELS,
  type CrmOpportunityView,
  type CrmPipelineStageDto,
} from "../../types/crm";
import { formatCurrency } from "../../utils/format";

type Props = {
  opportunity: CrmOpportunityView;
  stages: CrmPipelineStageDto[];
  onMove: (opportunity: CrmOpportunityView, stage: CrmPipelineStageDto) => void;
  moving: boolean;
};

export function CrmOpportunityCard({
  opportunity,
  stages,
  onMove,
  moving,
}: Props) {
  return (
    <article className="rounded-lg border border-border bg-card p-3 shadow-md space-y-3">
      <div className="space-y-1">
        <Link
          to={`/crm/opportunities/${opportunity.id}`}
          className="font-medium text-foreground hover:text-primary transition-colors duration-150"
        >
          {opportunity.name}
        </Link>
        <p className="text-xs text-muted-foreground">{partnerLabel(opportunity)}</p>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Badge variant={CRM_OPPORTUNITY_STATUS_BADGE[opportunity.status]}>
          {CRM_OPPORTUNITY_STATUS_LABELS[opportunity.status]}
        </Badge>
        <p className="font-bold text-sm tabular-nums">
          {formatCurrency(opportunity.expectedAmount, opportunity.currency)}
        </p>
      </div>

      {opportunity.status === "OPEN" ? (
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground">Mover a etapa</span>
          <SearchableDropdown<number>
            options={stages.map((stage) => ({
              value: stage.id,
              label: stage.name,
              keywords: stage.code,
            }))}
            value={opportunity.stageId}
            disabled={moving}
            aria-label={`Mover oportunidad ${opportunity.name}`}
            onValueChange={(nextStageId) => {
              const stage = stages.find((s) => s.id === nextStageId);
              if (stage && stage.id !== opportunity.stageId) {
                onMove(opportunity, stage);
              }
            }}
          />
        </div>
      ) : null}
    </article>
  );
}
