import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";

export type AttendanceStatus = "OPEN" | "CLOSED" | "CANCELLED";

export interface AttendanceEntry {
  id: number;
  companyId: number;
  employeeId: number;
  employeeName: string;
  employeeDocument: string;
  workDate: string;
  scheduledStart: string;
  scheduledEnd: string;
  checkedInAt: string;
  checkedOutAt: string | null;
  lateMinutes: number;
  workedMinutes: number;
  overtimeMinutes: number;
  status: AttendanceStatus;
  statusLabel: string;
  note: string | null;
  registeredAt: string;
  registeredBy: string;
  cancelReason: string | null;
}

export interface AttendanceMonth {
  period: string;
  locked: boolean;
  totals: {
    attendedDays: number;
    openDays: number;
    workedMinutes: number;
    lateMinutes: number;
    overtimeMinutes: number;
  };
  entries: AttendanceEntry[];
}

export interface AttendancePolicy {
  defaultStart: string;
  defaultEnd: string;
  breakMinutes: number;
  graceMinutes: number;
  minimumOvertimeMinutes: number;
  maximumShiftMinutes: number;
}

export interface CheckInRequest {
  employeeId: number;
  workDate: string;
  checkIn: string;
  checkOut: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  note: string | null;
}

const url = (suffix = "") => `${identityApiBase()}/hr/attendance${suffix}`;

export const AttendanceService = {
  async month(companyId: number, period: string, employeeId?: number | null): Promise<AttendanceMonth> {
    const response = await httpAuth.get<AttendanceMonth>(url(), {
      params: { companyId, period, employeeId: employeeId ?? undefined },
    });
    return response.data;
  },
  async policy(): Promise<AttendancePolicy> {
    const response = await httpAuth.get<AttendancePolicy>(url("/policy"));
    return response.data;
  },
  async checkIn(body: CheckInRequest): Promise<AttendanceEntry> {
    const response = await httpAuth.post<AttendanceEntry>(url("/check-in"), body);
    return response.data;
  },
  async checkOut(id: number, checkOut: string): Promise<AttendanceEntry> {
    const response = await httpAuth.post<AttendanceEntry>(url(`/${id}/check-out`), { checkOut });
    return response.data;
  },
  async cancel(id: number, reason: string): Promise<AttendanceEntry> {
    const response = await httpAuth.post<AttendanceEntry>(url(`/${id}/cancel`), { reason });
    return response.data;
  },
};
