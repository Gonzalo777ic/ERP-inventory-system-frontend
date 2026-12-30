/**
 * CRM DTOs aligned with com.valeerp.crm.
 * Stage names/codes come from the pipeline API.
 */

export type CrmStageOutcome = "OPEN" | "WON" | "LOST";

export type CrmOpportunityStatus = "OPEN" | "WON" | "LOST" | "CANCELLED";

export type CrmPipelineStageDto = {
  id: number;
  pipelineId: number;
  code: string;
  name: string;
  sequenceNo: number;
  outcome: CrmStageOutcome;
  probability: number;
};

export type CrmPipelineDto = {
  id: number;
  code: string;
  name: string;
  description: string | null;
  createdAt: string;
  stages: CrmPipelineStageDto[];
};

export type CrmOpportunityDto = {
  id: number;
  name: string;
  partnerId: number;
  leadId: number | null;
  pipelineId: number;
  stageId: number;
  status: CrmOpportunityStatus;
  expectedAmount: number;
  currency: string;
  notes: string | null;
  lostReason: string | null;
  createdAt: string;
  closedAt: string | null;
};

export type CrmOpportunityView = CrmOpportunityDto & {
  partnerName: string | null;
};

export type CrmOpportunityCreateRequest = {
  name: string;
  partnerId: number;
  leadId?: number | null;
  pipelineId: number;
  stageId?: number | null;
  expectedAmount?: number | null;
  currency?: string | null;
  notes?: string | null;
};

export type CrmStageWriteRequest = {
  code: string;
  name: string;
  sequenceNo: number | null;
  outcome: CrmStageOutcome;
  probability: number | null;
};

export type CrmPipelineUpdateRequest = {
  code: string;
  name: string;
  description: string | null;
};

export type CrmPipelineCreateRequest = CrmPipelineUpdateRequest & {
  stages?: CrmStageWriteRequest[];
};

export type CrmLeadStatus = "OPEN" | "QUALIFIED" | "DISQUALIFIED" | "CONVERTED";

export type CrmLeadWriteRequest = {
  title: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  partnerId: number | null;
  source: string | null;
  notes: string | null;
};

export type CrmLeadDto = CrmLeadWriteRequest & {
  id: number;
  status: CrmLeadStatus;
  disqualifyReason: string | null;
  convertedOpportunityId: number | null;
  createdAt: string;
};

export type CrmLeadView = CrmLeadDto & {
  partnerName: string | null;
};

export type CrmLeadConvertRequest = {
  pipelineId: number;
  stageId?: number | null;
  opportunityName?: string | null;
  expectedAmount?: number | null;
  currency?: string | null;
  notes?: string | null;
};

export const CRM_LEAD_STATUS_LABELS: Record<CrmLeadStatus, string> = {
  OPEN: "Abierto",
  QUALIFIED: "Calificado",
  DISQUALIFIED: "Descalificado",
  CONVERTED: "Convertido",
};

export const CRM_LEAD_STATUS_BADGE: Record<
  CrmLeadStatus,
  "info" | "success" | "danger" | "neutral"
> = {
  OPEN: "info",
  QUALIFIED: "success",
  DISQUALIFIED: "danger",
  CONVERTED: "neutral",
};

export const CRM_STAGE_OUTCOME_LABELS: Record<CrmStageOutcome, string> = {
  OPEN: "Abierta",
  WON: "Ganada",
  LOST: "Perdida",
};

export const CRM_OPPORTUNITY_STATUS_LABELS: Record<CrmOpportunityStatus, string> = {
  OPEN: "Abierta",
  WON: "Ganada",
  LOST: "Perdida",
  CANCELLED: "Cancelada",
};

export const CRM_OPPORTUNITY_STATUS_BADGE: Record<
  CrmOpportunityStatus,
  "info" | "success" | "danger" | "neutral"
> = {
  OPEN: "info",
  WON: "success",
  LOST: "danger",
  CANCELLED: "neutral",
};
