import { ApiRequestError, parseApiError } from "@/lib/apiError";
import { isAxiosError, type AxiosResponse } from "axios";
import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { LegalEntity } from "../../types/store";
import type {
  CashJournalOption,
  CashMovementCreateRequest,
  CashMovementResponse,
  CashMovementVoidRequest,
  CashPageResponse,
  CashRegisterCreateRequest,
  CashRegisterResponse,
  CashRegisterUpdateRequest,
  CashSessionCloseRequest,
  CashSessionOpenRequest,
  CashSessionResponse,
  TreasuryPaymentMethod,
} from "../../types/cash/session";

const treasuryUrl = (suffix: string) => `${storeApiBase()}/treasury${suffix}`;
const registersUrl = (suffix = "") => treasuryUrl(`/cash-registers${suffix}`);
const sessionsUrl = (suffix = "") => treasuryUrl(`/cash-sessions${suffix}`);
const movementsUrl = (suffix = "") => treasuryUrl(`/cash-movements${suffix}`);

const LOOKUP_PAGE_SIZE = 100;
export const CASH_SESSION_PAGE_SIZE = 20;
export const NEWEST_FIRST = "id,desc";

/** Propaga el mensaje de dominio del backend; nunca oculta el error. */
export async function unwrap<T>(request: Promise<AxiosResponse<T>>): Promise<T> {
  try {
    const response = await request;
    return response.data;
  } catch (error) {
    if (isAxiosError(error)) {
      const failure = parseApiError(error, "");
      if (failure.message) throw new ApiRequestError(failure);
    }
    throw error;
  }
}

/** Recorre todas las páginas de un maestro usado en selectores. */
export async function fetchAllPages<T>(
  url: string,
  params: Record<string, unknown> = {},
): Promise<T[]> {
  const rows: T[] = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages) {
    const data = await unwrap(
      httpStore.get<CashPageResponse<T>>(url, {
        params: { ...params, page, size: LOOKUP_PAGE_SIZE },
      }),
    );
    rows.push(...data.content);
    totalPages = data.totalPages;
    page += 1;
  }
  return rows;
}

export const CashSessionService = {
  listRegisters: (companyId: number): Promise<CashRegisterResponse[]> =>
    fetchAllPages<CashRegisterResponse>(registersUrl(), { companyId }),

  getRegister: (id: number): Promise<CashRegisterResponse> =>
    unwrap(httpStore.get<CashRegisterResponse>(registersUrl(`/${id}`))),

  createRegister: (payload: CashRegisterCreateRequest): Promise<CashRegisterResponse> =>
    unwrap(httpStore.post<CashRegisterResponse>(registersUrl(), payload)),

  updateRegister: (id: number, payload: CashRegisterUpdateRequest): Promise<CashRegisterResponse> =>
    unwrap(httpStore.put<CashRegisterResponse>(registersUrl(`/${id}`), payload)),

  retireRegister: async (id: number): Promise<void> => {
    await unwrap(httpStore.post<void>(registersUrl(`/${id}/retire`)));
  },

  listSessions: (cashRegisterId: number, page = 0): Promise<CashPageResponse<CashSessionResponse>> =>
    unwrap(
      httpStore.get<CashPageResponse<CashSessionResponse>>(sessionsUrl(), {
        params: { cashRegisterId, page, size: CASH_SESSION_PAGE_SIZE, sort: NEWEST_FIRST },
      }),
    ),

  /** La sesión abierta es la más reciente de la caja. */
  findOpenSession: async (cashRegisterId: number): Promise<CashSessionResponse | null> => {
    const data = await CashSessionService.listSessions(cashRegisterId);
    return data.content.find((session) => session.status === "OPEN") ?? null;
  },

  getSession: (id: number): Promise<CashSessionResponse> =>
    unwrap(httpStore.get<CashSessionResponse>(sessionsUrl(`/${id}`))),

  openSession: (payload: CashSessionOpenRequest): Promise<CashSessionResponse> =>
    unwrap(httpStore.post<CashSessionResponse>(sessionsUrl("/open"), payload)),

  closeSession: (id: number, payload: CashSessionCloseRequest): Promise<CashSessionResponse> =>
    unwrap(httpStore.post<CashSessionResponse>(sessionsUrl(`/${id}/close`), payload)),

  listMovements: (sessionId: number): Promise<CashMovementResponse[]> =>
    unwrap(
      httpStore.get<CashMovementResponse[]>(movementsUrl(), { params: { sessionId } }),
    ),

  registerMovement: (payload: CashMovementCreateRequest): Promise<CashMovementResponse> =>
    unwrap(httpStore.post<CashMovementResponse>(movementsUrl(), payload)),

  voidMovement: (id: number, payload: CashMovementVoidRequest): Promise<CashMovementResponse> =>
    unwrap(httpStore.post<CashMovementResponse>(movementsUrl(`/${id}/void`), payload)),

  listPaymentMethods: (): Promise<TreasuryPaymentMethod[]> =>
    unwrap(httpStore.get<TreasuryPaymentMethod[]>(treasuryUrl("/payment-methods"))),

  listCompanies: (): Promise<LegalEntity[]> =>
    unwrap(httpStore.get<LegalEntity[]>(`${storeApiBase()}/store/legal-entities`)),

  listJournals: (companyId: number): Promise<CashJournalOption[]> =>
    fetchAllPages<CashJournalOption>(`${storeApiBase()}/accounting/journals`, { companyId }),
};
