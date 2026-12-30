import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";
import type {
  CreateLaborSuspensionRequest,
  CreateVacationRestRequest,
  CreateVacationSaleRequest,
  SuspensionResponse,
  VacationPeriodBalance,
} from "../../types/hr/suspension";

const absencesUrl = (suffix = "") => `${identityApiBase()}/hr/absences${suffix}`;

export { readApiError as readSuspensionError } from "@/lib/apiError";

export const SuspensionService = {
  async listByCompany(companyId: number): Promise<SuspensionResponse[]> {
    const response = await httpAuth.get<SuspensionResponse[]>(absencesUrl(), {
      params: { companyId },
    });
    return response.data;
  },

  async listByEmployee(employeeId: number): Promise<SuspensionResponse[]> {
    const response = await httpAuth.get<SuspensionResponse[]>(absencesUrl(), {
      params: { employeeId },
    });
    return response.data;
  },

  async vacationPeriods(
    employeeId: number,
    reference?: string
  ): Promise<VacationPeriodBalance[]> {
    const response = await httpAuth.get<VacationPeriodBalance[]>(
      absencesUrl("/vacation-periods"),
      { params: { employeeId, reference } }
    );
    return response.data;
  },

  async createVacationSale(
    request: CreateVacationSaleRequest
  ): Promise<SuspensionResponse> {
    const response = await httpAuth.post<SuspensionResponse>(
      absencesUrl("/vacation-sale"),
      request
    );
    return response.data;
  },

  async createVacationRest(
    request: CreateVacationRestRequest
  ): Promise<SuspensionResponse> {
    const response = await httpAuth.post<SuspensionResponse>(
      absencesUrl("/vacation-rest"),
      request
    );
    return response.data;
  },

  async createLaborSuspension(
    request: CreateLaborSuspensionRequest
  ): Promise<SuspensionResponse> {
    const response = await httpAuth.post<SuspensionResponse>(
      absencesUrl("/labor-suspension"),
      request
    );
    return response.data;
  },

  /** Anulación del libro. No es borrado físico. */
  async cancel(id: number, reason?: string): Promise<SuspensionResponse> {
    const response = await httpAuth.post<SuspensionResponse>(
      absencesUrl(`/${id}/cancel`),
      { reason: reason ?? "Anulación de suspensión" }
    );
    return response.data;
  },
};
