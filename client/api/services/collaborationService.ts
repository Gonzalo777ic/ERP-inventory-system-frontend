import { serviceDelete, serviceGet, servicePost, type ServiceSource } from "../serviceClient";

const BASE = "/collaboration";
const FILE_FIELD = "file";

export type InventoryCollaborationEntity = "PURCHASE_ORDER" | "VENDOR_BILL";
export type CommercialCollaborationEntity = "SALE" | "SALE_ORDER" | "INVOICE";

export type CollaborationTarget =
  | { source: "inventory"; entityType: InventoryCollaborationEntity; entityId: number }
  | { source: "commercial"; entityType: CommercialCollaborationEntity; entityId: number };

export type CollaborationComment = {
  id: number;
  text: string;
  author: string | null;
  createdAt: string;
};

export type CollaborationAttachment = {
  id: number;
  fileName: string;
  contentType: string;
  size: number;
  uploadedBy: string | null;
  uploadedAt: string;
};

const targetKey = ({ source, entityType, entityId }: CollaborationTarget) =>
  ["collaboration", source, entityType, entityId] as const;

export const collaborationKeys = {
  comments: (target: CollaborationTarget) => [...targetKey(target), "comments"] as const,
  attachments: (target: CollaborationTarget) => [...targetKey(target), "attachments"] as const,
};

const entityPath = ({ entityType, entityId }: CollaborationTarget) => `${BASE}/${entityType}/${entityId}`;

export const CollaborationService = {
  comments: (target: CollaborationTarget) =>
    serviceGet<CollaborationComment[]>(target.source, `${entityPath(target)}/comments`),

  comment: (target: CollaborationTarget, text: string) =>
    servicePost<CollaborationComment>(target.source, `${entityPath(target)}/comments`, { text }),

  retireComment: (source: ServiceSource, id: number) => serviceDelete(source, `${BASE}/comments/${id}`),

  attachments: (target: CollaborationTarget) =>
    serviceGet<CollaborationAttachment[]>(target.source, `${entityPath(target)}/attachments`),

  attach: (target: CollaborationTarget, file: File) => {
    const body = new FormData();
    body.append(FILE_FIELD, file);
    return servicePost<CollaborationAttachment>(target.source, `${entityPath(target)}/attachments`, body);
  },

  content: (source: ServiceSource, id: number) =>
    serviceGet<Blob>(source, `${BASE}/attachments/${id}/content`, { responseType: "blob" }),

  retireAttachment: (source: ServiceSource, id: number) => serviceDelete(source, `${BASE}/attachments/${id}`),
};
