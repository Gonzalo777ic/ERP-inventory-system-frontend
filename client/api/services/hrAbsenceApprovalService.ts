import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";
import type { SuspensionResponse, SuspensionStatus } from "../../types/hr/suspension";

export type AbsenceRequestStatus = SuspensionStatus | "REJECTED";

export interface AbsenceRequest extends Omit<SuspensionResponse, "status"> {
  status: AbsenceRequestStatus;
  approvedBy: string | null;
  rejectedAt: string | null;
  rejectedBy: string | null;
  rejectReason: string | null;
}

const url = (suffix = "") => `${identityApiBase()}/hr/absences${suffix}`;

export const AbsenceApprovalService = {
  async inbox(companyId: number, resolved: boolean): Promise<AbsenceRequest[]> {
    const response = await httpAuth.get<AbsenceRequest[]>(url("/inbox"), { params: { companyId, resolved } });
    return response.data;
  },
  async approve(id: number): Promise<AbsenceRequest> {
    const response = await httpAuth.post<AbsenceRequest>(url(`/${id}/approve`));
    return response.data;
  },
  async reject(id: number, reason: string): Promise<AbsenceRequest> {
    const response = await httpAuth.post<AbsenceRequest>(url(`/${id}/reject`), { reason });
    return response.data;
  },
};
