import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ACCESS_KEYS, ACCESS_STALE_MS, AccessService } from "@/api/services/accessService";
import { useAuthStore } from "@/store/auth";

/** Códigos de permiso sembrados por identidad. */
export const PERMISSIONS = {
  catalogProductUnlink: "catalog.product.unlink",
  warehouseCreate: "inventory.warehouse.create",
  warehouseUnlink: "inventory.warehouse.unlink",
  branchCreate: "inventory.branch.create",
  branchUnlink: "inventory.branch.unlink",
  purchaseOrderCreate: "purchase.order.create",
  supplierCreate: "purchase.supplier.create",
  supplierUnlink: "purchase.supplier.unlink",
  salesOrderCreate: "sales.order.create",
  clientCreate: "sales.client.create",
  clientUnlink: "sales.client.unlink",
  accountingEntryCreate: "accounting.entry.create",
  employeeCreate: "hr.employee.create",
  employeeUnlink: "hr.employee.unlink",
  dashboardWrite: "identity.dashboard.write",
  collectionWrite: "sales.collection.write",
  purchaseCollaborationRead: "purchase.collaboration.read",
  purchaseCollaborationCreate: "purchase.collaboration.create",
  purchaseCollaborationUnlink: "purchase.collaboration.unlink",
  salesCollaborationRead: "sales.collaboration.read",
  salesCollaborationCreate: "sales.collaboration.create",
  salesCollaborationUnlink: "sales.collaboration.unlink",
  accountingCollaborationRead: "accounting.collaboration.read",
  accountingCollaborationCreate: "accounting.collaboration.create",
  accountingCollaborationUnlink: "accounting.collaboration.unlink",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

function useSession() {
  const token = useAuthStore((state) => state.token);
  const subject = useAuthStore((state) => String(state.user?.sub ?? ""));
  return { token, subject };
}

export function useVisibleMenus() {
  const { token, subject } = useSession();
  return useQuery({
    queryKey: ACCESS_KEYS.menus(subject),
    queryFn: () => AccessService.visibleMenus(token!),
    enabled: Boolean(token),
    staleTime: ACCESS_STALE_MS,
  });
}

export function usePermissions() {
  const { token, subject } = useSession();
  const query = useQuery({
    queryKey: ACCESS_KEYS.snapshot(subject),
    queryFn: () => AccessService.snapshot(token!),
    enabled: Boolean(token),
    staleTime: ACCESS_STALE_MS,
  });
  const granted = useMemo(() => new Set(query.data?.permissions ?? []), [query.data]);
  return {
    can: (permission: PermissionCode) => granted.has(permission),
    isLoading: query.isLoading,
    isError: query.isError,
  };
}

export function usePermission(permission: PermissionCode): boolean {
  return usePermissions().can(permission);
}
