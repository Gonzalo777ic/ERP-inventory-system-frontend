import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import { fetchAllCommercialPages } from "./commercialApi";
import { crmQueryKeys } from "./crmService";
import { PartnerService } from "./partnerService";
import type {
  CrmLeadConvertRequest,
  CrmLeadDto,
  CrmLeadStatus,
  CrmLeadView,
  CrmLeadWriteRequest,
  CrmOpportunityDto,
} from "../../types/crm";

export const crmLeadQueryKeys = {
  all: [...crmQueryKeys.all, "leads"] as const,
  list: (status?: CrmLeadStatus) =>
    [...crmLeadQueryKeys.all, status ?? "ALL"] as const,
};

const leadsUrl = (suffix = "") => `${storeApiBase()}/crm/leads${suffix}`;

export const CrmLeadService = {
  list: async (status?: CrmLeadStatus): Promise<CrmLeadView[]> => {
    const leads = await fetchAllCommercialPages<CrmLeadDto>(leadsUrl(), { status });
    const partnerIds = leads.flatMap((lead) => (lead.partnerId == null ? [] : [lead.partnerId]));
    const names = await PartnerService.namesById(partnerIds);
    return leads
      .map((lead) => ({
        ...lead,
        partnerName: lead.partnerId == null ? null : names.get(lead.partnerId) ?? null,
      }))
      .sort((a, b) => b.id - a.id);
  },

  create: async (payload: CrmLeadWriteRequest): Promise<CrmLeadDto> => {
    const { data } = await httpStore.post<CrmLeadDto>(leadsUrl(), payload);
    return data;
  },

  update: async (id: number, payload: CrmLeadWriteRequest): Promise<CrmLeadDto> => {
    const { data } = await httpStore.put<CrmLeadDto>(leadsUrl(`/${id}`), payload);
    return data;
  },

  qualify: async (id: number): Promise<CrmLeadDto> => {
    const { data } = await httpStore.post<CrmLeadDto>(leadsUrl(`/${id}/qualify`));
    return data;
  },

  disqualify: async (id: number, reason: string): Promise<CrmLeadDto> => {
    const { data } = await httpStore.post<CrmLeadDto>(leadsUrl(`/${id}/disqualify`), { reason });
    return data;
  },

  convert: async (id: number, payload: CrmLeadConvertRequest): Promise<CrmOpportunityDto> => {
    const { data } = await httpStore.post<CrmOpportunityDto>(leadsUrl(`/${id}/convert`), payload);
    return data;
  },

  retire: async (id: number): Promise<void> => {
    await httpStore.post(leadsUrl(`/${id}/retire`));
  },
};
