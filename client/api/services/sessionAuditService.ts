import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";

const sessionsUrl = (suffix = "") => `${identityApiBase()}/auth/sessions${suffix}`;

export const SESSION_STATUS = {
  ACTIVE: "ACTIVE",
  VOIDED: "VOIDED",
} as const;

export type SessionStatus = (typeof SESSION_STATUS)[keyof typeof SESSION_STATUS];

export interface LoginSession {
  id: number;
  userId: number;
  username: string;
  startedAt: string;
  endedAt: string | null;
  status: SessionStatus;
  clientIp: string | null;
  userAgent: string | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidReason: string | null;
  provider: SessionProvider;
}

export const SESSION_PROVIDER = {
  LOCAL: "LOCAL",
  AUTH0: "AUTH0",
} as const;

export type SessionProvider = (typeof SESSION_PROVIDER)[keyof typeof SESSION_PROVIDER];

export function isActiveSession(session: LoginSession): boolean {
  return session.status === SESSION_STATUS.ACTIVE && session.endedAt == null;
}

export const SessionAuditService = {
  async list(): Promise<LoginSession[]> {
    const { data } = await httpAuth.get<LoginSession[]>(sessionsUrl());
    return data;
  },

  async listByUser(userId: number): Promise<LoginSession[]> {
    const { data } = await httpAuth.get<LoginSession[]>(sessionsUrl(`/user/${userId}`));
    return data;
  },

  /** Anula la sesión en el libro; la fila sigue consultable. */
  async close(sessionId: number, reason?: string): Promise<LoginSession> {
    const { data } = await httpAuth.post<LoginSession>(sessionsUrl(`/${sessionId}/void`), {
      reason: reason?.trim() || null,
    });
    return data;
  },
};
