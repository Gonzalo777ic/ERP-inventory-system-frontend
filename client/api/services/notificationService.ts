import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";
import type { AuditFields } from "@/types/audit";
import type { PageResponse } from "@/types/pagination";

/** Alineado con NotificationType de identidad. */
export const NOTIFICATION_TYPE_LABELS = {
  APPROVAL: "Aprobación",
  LOW_STOCK: "Stock bajo",
  DUE_DATE: "Vencimiento",
  TASK_ASSIGNED: "Tarea asignada",
} as const;

export type NotificationType = keyof typeof NOTIFICATION_TYPE_LABELS;

export type NotificationEntry = {
  id: number;
  companyId: number;
  recipientUserId: number;
  type: NotificationType;
  typeLabel: string;
  title: string;
  body: string | null;
  link: string | null;
  sourceService: string;
  sourceKey: string;
  createdAt: string;
  readAt: string | null;
  audit: AuditFields | null;
};

export type NotificationQuery = {
  page: number;
  size: number;
  unreadOnly?: boolean;
  type?: NotificationType;
};

export const NOTIFICATIONS_PATH = "/notifications";
export const NOTIFICATION_POLL_MS = 60_000;

export const notificationKeys = {
  all: ["notifications"] as const,
  unread: ["notifications", "unread-count"] as const,
  list: (query: NotificationQuery) => ["notifications", "list", query] as const,
};

const url = (suffix = "") => `${identityApiBase()}/notifications${suffix}`;

export const NotificationService = {
  list: async (query: NotificationQuery): Promise<PageResponse<NotificationEntry>> =>
    (await httpAuth.get<PageResponse<NotificationEntry>>(url(), { params: query })).data,

  unreadCount: async (): Promise<number> => (await httpAuth.get<{ count: number }>(url("/unread-count"))).data.count,

  markRead: async (id: number): Promise<NotificationEntry> =>
    (await httpAuth.post<NotificationEntry>(url(`/${id}/read`))).data,

  readAll: async (): Promise<number> => (await httpAuth.post<{ updated: number }>(url("/read-all"))).data.updated,
};

/** Solo se siguen rutas internas del ERP. */
export function notificationRoute(link: string | null): string | null {
  if (!link || !link.startsWith("/") || link.startsWith("//") || link.includes("\\")) return null;
  return link;
}
