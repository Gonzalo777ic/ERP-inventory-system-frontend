/** Tipos del libro de suspensiones laborales (contexto RRHH / identity). */

export const SUSPENSION_TYPES = [
  "VACATION_REST",
  "VACATION_SALE",
  "LABOR_SUSPENSION",
  "VACATION",
  "SICK",
  "PERSONAL",
  "UNPAID",
  "UNJUSTIFIED",
  "OTHER",
] as const;

export type SuspensionType = (typeof SUSPENSION_TYPES)[number];

export const SUSPENSION_TYPE_LABELS: Record<SuspensionType, string> = {
  VACATION_REST: "S.I. DESCANSO VACACIONAL",
  VACATION_SALE: "VENTA DE VACACIONES",
  LABOR_SUSPENSION: "SUSPENSIÓN LABORAL",
  VACATION: "VACACIÓN",
  SICK: "ENFERMEDAD",
  PERSONAL: "PERSONAL",
  UNPAID: "SIN GOCE",
  UNJUSTIFIED: "S.P. FALTA NO JUSTIFICADA",
  OTHER: "OTRA",
};

export const SUSPENSION_STATUSES = ["DRAFT", "APPROVED", "COMPLETED", "CANCELLED", "REJECTED"] as const;
export type SuspensionStatus = (typeof SUSPENSION_STATUSES)[number];

export interface SuspensionResponse {
  id: number;
  employeeId: number;
  companyId: number;
  absenceType: SuspensionType;
  absenceTypeLabel: string;
  status: SuspensionStatus;
  startsOn: string;
  endsOn: string;
  daysCount: number;
  vacationPeriod: string | null;
  documentNumber: string | null;
  reason: string | null;
  employeeDocument: string | null;
  employeeName: string | null;
  registeredAt: string;
  approvedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  cancelReason: string | null;
  approvedBy?: string | null;
  rejectedAt?: string | null;
  rejectedBy?: string | null;
  rejectReason?: string | null;
}

export interface VacationPeriodBalance {
  period: string;
  entitledDays: string;
  consumedDays: string;
  remainingDays: string;
}

export interface CreateVacationSaleRequest {
  employeeId: number;
  vacationPeriod: string;
  referenceDate: string;
  daysToPay: number;
  documentNumber?: string;
  observations: string;
}

export interface CreateVacationRestRequest {
  employeeId: number;
  vacationPeriod: string;
  startsOn: string;
  endsOn: string;
  documentNumber?: string;
  observations: string;
}

export interface CreateLaborSuspensionRequest {
  employeeId: number;
  startsOn: string;
  endsOn: string;
  documentNumber?: string;
  observations: string;
}
