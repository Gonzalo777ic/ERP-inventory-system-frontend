import type { CollaborationTarget } from "@/api/services/collaborationService";
import { PERMISSIONS, usePermissions, type PermissionCode } from "@/hooks/useAccess";

type Codes = { read: PermissionCode; create: PermissionCode; unlink: PermissionCode };

const PURCHASE: Codes = {
  read: PERMISSIONS.purchaseCollaborationRead,
  create: PERMISSIONS.purchaseCollaborationCreate,
  unlink: PERMISSIONS.purchaseCollaborationUnlink,
};
const SALES: Codes = {
  read: PERMISSIONS.salesCollaborationRead,
  create: PERMISSIONS.salesCollaborationCreate,
  unlink: PERMISSIONS.salesCollaborationUnlink,
};
const ACCOUNTING: Codes = {
  read: PERMISSIONS.accountingCollaborationRead,
  create: PERMISSIONS.accountingCollaborationCreate,
  unlink: PERMISSIONS.accountingCollaborationUnlink,
};

const CODES: Record<CollaborationTarget["entityType"], Codes> = {
  PURCHASE_ORDER: PURCHASE,
  VENDOR_BILL: PURCHASE,
  SALE: SALES,
  SALE_ORDER: SALES,
  INVOICE: ACCOUNTING,
};

export type CollaborationActions = { canCreate: boolean; canRetire: boolean };

export function useCollaborationAccess(entityType: CollaborationTarget["entityType"]) {
  const { can, isError } = usePermissions();
  const codes = CODES[entityType];
  // Si no se pudo leer el snapshot, decide el backend.
  const allowed = (code: PermissionCode) => isError || can(code);
  return {
    canRead: allowed(codes.read),
    actions: { canCreate: allowed(codes.create), canRetire: allowed(codes.unlink) },
  };
}
