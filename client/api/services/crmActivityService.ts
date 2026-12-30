import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { CommercialCatalogItem } from "./commercialApi";
import { crmQueryKeys } from "./crmService";
import { PartnerService } from "./partnerService";
import type {
  CrmActivityCreateRequest,
  CrmActivityDto,
  CrmActivityUpdateRequest,
  CrmAgendaDto,
  CrmAgendaItem,
  CrmAgendaView,
} from "../../types/crmActivity";

export const CRM_REMINDER_REFRESH_MS = 60_000;

export const crmActivityQueryKeys = {
  all: [...crmQueryKeys.all, "activities"] as const,
  types: () => [...crmActivityQueryKeys.all, "types"] as const,
  agenda: () => [...crmActivityQueryKeys.all, "agenda"] as const,
  forOpportunity: (opportunityId: number) =>
    [...crmActivityQueryKeys.all, "opportunity", opportunityId] as const,
};

const crmUrl = (suffix: string) => `${storeApiBase()}/crm${suffix}`;

export const CrmActivityService = {
  listTypes: async (): Promise<CommercialCatalogItem[]> => {
    const { data } = await httpStore.get<CommercialCatalogItem[]>(crmUrl("/activity-types"));
    return data;
  },

  listForOpportunity: async (opportunityId: number): Promise<CrmActivityDto[]> => {
    const { data } = await httpStore.get<CrmActivityDto[]>(
      crmUrl(`/opportunities/${opportunityId}/activities`),
    );
    return data;
  },

  agenda: async (): Promise<CrmAgendaView> => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const { data } = await httpStore.get<CrmAgendaDto>(crmUrl("/activities/agenda"), {
      params: { zone },
    });
    const all = [
      ...data.reminders,
      ...data.overdue,
      ...data.today,
      ...data.upcoming,
      ...data.unscheduled,
    ];
    const names = await PartnerService.namesById(
      all.flatMap((item) => (item.partnerId == null ? [] : [item.partnerId])),
    );
    const withNames = (items: CrmAgendaItem[]) =>
      items.map((item) => ({
        ...item,
        partnerName: item.partnerId == null ? null : names.get(item.partnerId) ?? null,
      }));
    return {
      date: data.date,
      reminders: withNames(data.reminders),
      overdue: withNames(data.overdue),
      today: withNames(data.today),
      upcoming: withNames(data.upcoming),
      unscheduled: withNames(data.unscheduled),
    };
  },

  schedule: async (opportunityId: number, payload: CrmActivityCreateRequest): Promise<CrmActivityDto> => {
    const { data } = await httpStore.post<CrmActivityDto>(
      crmUrl(`/opportunities/${opportunityId}/activities`),
      payload,
    );
    return data;
  },

  reschedule: async (id: number, payload: CrmActivityUpdateRequest): Promise<CrmActivityDto> => {
    const { data } = await httpStore.put<CrmActivityDto>(crmUrl(`/activities/${id}`), payload);
    return data;
  },

  complete: async (id: number, notes: string | null): Promise<CrmActivityDto> => {
    const { data } = await httpStore.post<CrmActivityDto>(crmUrl(`/activities/${id}/complete`), {
      notes,
    });
    return data;
  },

  cancel: async (id: number, reason: string): Promise<CrmActivityDto> => {
    const { data } = await httpStore.post<CrmActivityDto>(crmUrl(`/activities/${id}/cancel`), {
      reason,
    });
    return data;
  },

  dismissReminder: async (id: number): Promise<CrmActivityDto> => {
    const { data } = await httpStore.post<CrmActivityDto>(
      crmUrl(`/activities/${id}/reminder/dismiss`),
    );
    return data;
  },
};
