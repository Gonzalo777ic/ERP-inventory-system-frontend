/** Activity and forecast DTOs aligned with com.valeerp.crm. */

export type CrmActivityType = "CALL" | "EMAIL" | "MEETING";
export type CrmActivityStatus = "PLANNED" | "COMPLETED" | "CANCELLED";

export type CrmActivityDto = {
  id: number;
  opportunityId: number;
  type: CrmActivityType;
  status: CrmActivityStatus;
  subject: string;
  notes: string | null;
  dueAt: string | null;
  createdAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  reminderAt: string | null;
  reminderDismissedAt: string | null;
  assigneeUserId: number | null;
};

export type CrmActivityUpdateRequest = {
  subject: string;
  notes: string | null;
  dueAt: string | null;
  reminderAt: string | null;
  assigneeUserId: number | null;
};

export type CrmActivityCreateRequest = CrmActivityUpdateRequest & {
  type: CrmActivityType;
};

export type CrmAgendaItem = {
  activity: CrmActivityDto;
  opportunityName: string | null;
  partnerId: number | null;
};

export type CrmAgendaDto = {
  date: string;
  reminders: CrmAgendaItem[];
  overdue: CrmAgendaItem[];
  today: CrmAgendaItem[];
  upcoming: CrmAgendaItem[];
  unscheduled: CrmAgendaItem[];
};

export type CrmAgendaItemView = CrmAgendaItem & { partnerName: string | null };

export type CrmAgendaView = {
  date: string;
  reminders: CrmAgendaItemView[];
  overdue: CrmAgendaItemView[];
  today: CrmAgendaItemView[];
  upcoming: CrmAgendaItemView[];
  unscheduled: CrmAgendaItemView[];
};

export const CRM_ACTIVITY_TYPE_LABELS: Record<CrmActivityType, string> = {
  CALL: "Llamada",
  EMAIL: "Correo",
  MEETING: "Reunión",
};

export const CRM_ACTIVITY_STATUS_LABELS: Record<CrmActivityStatus, string> = {
  PLANNED: "Planificada",
  COMPLETED: "Completada",
  CANCELLED: "Cancelada",
};

export const CRM_ACTIVITY_STATUS_BADGE: Record<CrmActivityStatus, "info" | "success" | "neutral"> = {
  PLANNED: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
};

export type CrmForecastStageLine = {
  stageId: number;
  stageName: string;
  probability: number;
  currency: string;
  opportunityCount: number;
  expectedAmount: number;
  weightedAmount: number;
};

export type CrmForecastTotal = {
  currency: string;
  opportunityCount: number;
  expectedAmount: number;
  weightedAmount: number;
};

export type CrmForecastDto = {
  pipelineId: number;
  pipelineName: string;
  stages: CrmForecastStageLine[];
  totals: CrmForecastTotal[];
};
