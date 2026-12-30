import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { CommercialCatalogItem } from "./commercialApi";
import { crmQueryKeys } from "./crmService";
import type {
  CrmPipelineCreateRequest,
  CrmPipelineDto,
  CrmPipelineStageDto,
  CrmPipelineUpdateRequest,
  CrmStageWriteRequest,
} from "../../types/crm";
import type { CrmForecastDto } from "../../types/crmActivity";

export const crmStageOutcomesQueryKey = [...crmQueryKeys.all, "stage-outcomes"] as const;

export const crmForecastQueryKey = (pipelineId: number) =>
  [...crmQueryKeys.opportunities(), "forecast", pipelineId] as const;

const pipelinesUrl = (suffix = "") => `${storeApiBase()}/crm/pipelines${suffix}`;

export const CrmPipelineService = {
  create: async (payload: CrmPipelineCreateRequest): Promise<CrmPipelineDto> => {
    const { data } = await httpStore.post<CrmPipelineDto>(pipelinesUrl(), payload);
    return data;
  },

  update: async (id: number, payload: CrmPipelineUpdateRequest): Promise<CrmPipelineDto> => {
    const { data } = await httpStore.put<CrmPipelineDto>(pipelinesUrl(`/${id}`), payload);
    return data;
  },

  retire: async (id: number): Promise<void> => {
    await httpStore.post(pipelinesUrl(`/${id}/retire`));
  },

  addStage: async (pipelineId: number, payload: CrmStageWriteRequest): Promise<CrmPipelineStageDto> => {
    const { data } = await httpStore.post<CrmPipelineStageDto>(
      pipelinesUrl(`/${pipelineId}/stages`),
      payload,
    );
    return data;
  },

  updateStage: async (
    pipelineId: number,
    stageId: number,
    payload: CrmStageWriteRequest,
  ): Promise<CrmPipelineStageDto> => {
    const { data } = await httpStore.put<CrmPipelineStageDto>(
      pipelinesUrl(`/${pipelineId}/stages/${stageId}`),
      payload,
    );
    return data;
  },

  retireStage: async (pipelineId: number, stageId: number): Promise<void> => {
    await httpStore.post(pipelinesUrl(`/${pipelineId}/stages/${stageId}/retire`));
  },

  forecast: async (pipelineId: number): Promise<CrmForecastDto> => {
    const { data } = await httpStore.get<CrmForecastDto>(pipelinesUrl(`/${pipelineId}/forecast`));
    return data;
  },

  listStageOutcomes: async (): Promise<CommercialCatalogItem[]> => {
    const { data } = await httpStore.get<CommercialCatalogItem[]>(pipelinesUrl("/stage-outcomes"));
    return data;
  },
};
