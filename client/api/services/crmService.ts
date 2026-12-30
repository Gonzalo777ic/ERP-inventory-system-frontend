import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import { fetchAllCommercialPages } from "./commercialApi";
import { withPartnerNames } from "./partnerService";
import type {
  CrmOpportunityCreateRequest,
  CrmOpportunityDto,
  CrmOpportunityView,
  CrmPipelineDto,
  CrmPipelineStageDto,
} from "../../types/crm";

export const CRM_QUERY_STALE_MS = 60_000;

export const crmQueryKeys = {
  all: ["crm"] as const,
  pipelines: () => [...crmQueryKeys.all, "pipelines"] as const,
  stages: (pipelineId: number) =>
    [...crmQueryKeys.pipelines(), pipelineId, "stages"] as const,
  opportunities: () => [...crmQueryKeys.all, "opportunities"] as const,
  pipelineOpportunities: (pipelineId: number) =>
    [...crmQueryKeys.opportunities(), "pipeline", pipelineId] as const,
  opportunity: (id: number) =>
    [...crmQueryKeys.opportunities(), id] as const,
};

const crmUrl = (suffix: string) => `${storeApiBase()}/crm${suffix}`;

export const CrmService = {
  listPipelines: async (): Promise<CrmPipelineDto[]> =>
    fetchAllCommercialPages<CrmPipelineDto>(crmUrl("/pipelines")),

  /** Active stages of a pipeline, already ordered by the backend. */
  listStages: async (pipelineId: number): Promise<CrmPipelineStageDto[]> => {
    const { data } = await httpStore.get<CrmPipelineStageDto[]>(
      crmUrl(`/pipelines/${pipelineId}/stages`),
    );
    return data;
  },

  listOpportunities: async (pipelineId: number): Promise<CrmOpportunityView[]> => {
    const opportunities = await fetchAllCommercialPages<CrmOpportunityDto>(
      crmUrl("/opportunities"),
      { pipelineId },
    );
    return withPartnerNames(opportunities);
  },

  getOpportunity: async (id: number): Promise<CrmOpportunityView> => {
    const { data } = await httpStore.get<CrmOpportunityDto>(crmUrl(`/opportunities/${id}`));
    const [view] = await withPartnerNames([data]);
    return view;
  },

  createOpportunity: async (payload: CrmOpportunityCreateRequest): Promise<CrmOpportunityDto> => {
    const { data } = await httpStore.post<CrmOpportunityDto>(crmUrl("/opportunities"), payload);
    return data;
  },

  moveOpportunity: async (opportunityId: number, stageId: number): Promise<CrmOpportunityDto> => {
    const { data } = await httpStore.post<CrmOpportunityDto>(
      crmUrl(`/opportunities/${opportunityId}/move-stage`),
      { stageId },
    );
    return data;
  },

  loseOpportunity: async (opportunityId: number, reason: string): Promise<CrmOpportunityDto> => {
    const { data } = await httpStore.post<CrmOpportunityDto>(
      crmUrl(`/opportunities/${opportunityId}/lose`),
      { reason },
    );
    return data;
  },
};
