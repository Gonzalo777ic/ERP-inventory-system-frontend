import { storeApiBase } from "../apiBases";
import { http } from "../http";
import { httpStore } from "../httpStore";
import type { AuditTarget, ChangeHistoryEntry } from "@/types/audit";

const HISTORY_PATH = "/audit/history";

export const auditQueryKeys = {
  all: ["audit-history"] as const,
  history: ({ source, entityType, entityId }: AuditTarget) => ["audit-history", source, entityType, entityId] as const,
};

export const AuditService = {
  history: async ({ source, entityType, entityId }: AuditTarget): Promise<ChangeHistoryEntry[]> => {
    const path = `${HISTORY_PATH}/${entityType}/${entityId}`;
    const response =
      source === "inventory"
        ? await http.get<ChangeHistoryEntry[]>(path)
        : await httpStore.get<ChangeHistoryEntry[]>(`${storeApiBase()}${path}`);
    return response.data;
  },
};
