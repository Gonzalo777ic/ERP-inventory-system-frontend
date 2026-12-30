import type { ReactNode } from "react";
import { usePermission, type PermissionCode } from "@/hooks/useAccess";

/** Muestra su contenido solo si el usuario tiene el permiso indicado. */
export function PermissionGuard({
  permission,
  fallback = null,
  children,
}: {
  permission: PermissionCode;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  return <>{usePermission(permission) ? children : fallback}</>;
}
