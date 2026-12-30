import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { LayoutDashboard, Loader2 } from "lucide-react";
import { DashboardLayoutService, dashboardLayoutKeys } from "@/api/services/dashboardLayoutService";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Label } from "@/components/ui/label";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { PERMISSIONS, usePermissions } from "@/hooks/useAccess";
import { useActiveCompany } from "@/hooks/useActiveCompany";
import { RoleDashboardEditor } from "./RoleDashboardEditor";

const ROLE_PARAM = "role";
const CATALOG_STALE_MS = 5 * 60 * 1000;

function Loading({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
      <Loader2 className="h-8 w-8 animate-spin text-primary" /> {label}
    </div>
  );
}

export default function DashboardSettingsPage() {
  const permissions = usePermissions();
  const { company } = useActiveCompany();
  const allowed = permissions.can(PERMISSIONS.dashboardWrite);

  return (
    <div className="space-y-6 p-6">
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Tablero por rol</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Elige qué widgets ve cada rol{company ? ` en ${company.legalName}` : ""}.
        </p>
      </div>
      {permissions.isLoading ? (
        <Loading label="Verificando permisos…" />
      ) : !allowed ? (
        <p className="rounded-lg border border-border bg-card py-10 text-center text-muted-foreground">
          {permissions.isError
            ? "No se pudieron verificar tus permisos."
            : "No tienes permiso para configurar el tablero."}
        </p>
      ) : !company ? (
        <p className="py-10 text-center text-muted-foreground">Necesitas una compañía activa para configurar el tablero.</p>
      ) : (
        <DashboardSettings />
      )}
    </div>
  );
}

function DashboardSettings() {
  const [params, setParams] = useSearchParams();
  const rolesQuery = useQuery({ queryKey: dashboardLayoutKeys.roles, queryFn: DashboardLayoutService.roles });
  const widgetsQuery = useQuery({
    queryKey: dashboardLayoutKeys.widgets,
    queryFn: DashboardLayoutService.widgets,
    staleTime: CATALOG_STALE_MS,
  });
  const roles = rolesQuery.data ?? [];
  const requested = Number(params.get(ROLE_PARAM));
  const roleId = roles.find((role) => role.id === requested)?.id ?? roles[0]?.id ?? null;
  const layoutQuery = useQuery({
    queryKey: dashboardLayoutKeys.role(roleId ?? 0),
    queryFn: () => DashboardLayoutService.roleLayout(roleId as number),
    enabled: roleId != null,
  });

  const failed = [rolesQuery, widgetsQuery].find((query) => query.isError);
  if (failed) {
    return (
      <QueryErrorState
        title="No se pudieron cargar los roles o los widgets"
        error={failed.error}
        retrying={failed.isFetching}
        onRetry={() => void failed.refetch()}
      />
    );
  }
  if (rolesQuery.isLoading || widgetsQuery.isLoading) return <Loading label="Cargando roles…" />;
  if (roleId == null) return <p className="py-10 text-center text-muted-foreground">No hay roles registrados.</p>;

  return (
    <div className="space-y-6">
      <div className="max-w-sm space-y-2">
        <Label htmlFor="dashboard-role">Rol</Label>
        <SearchableDropdown<number>
          id="dashboard-role"
          options={roles.map((role) => ({ value: role.id, label: role.name, keywords: role.description ?? undefined }))}
          value={roleId}
          onValueChange={(value) => {
            if (value !== "" && value !== roleId) setParams({ [ROLE_PARAM]: String(value) }, { replace: true });
          }}
          placeholder="Selecciona un rol"
          searchPlaceholder="Buscar rol…"
          emptyText="No hay roles que coincidan."
        />
      </div>
      {layoutQuery.isLoading ? (
        <Loading label="Cargando tablero…" />
      ) : layoutQuery.isError ? (
        <QueryErrorState
          title="No se pudo cargar el tablero del rol"
          error={layoutQuery.error}
          retrying={layoutQuery.isFetching}
          onRetry={() => void layoutQuery.refetch()}
        />
      ) : layoutQuery.data ? (
        <RoleDashboardEditor key={layoutQuery.data.roleId} layout={layoutQuery.data} catalog={widgetsQuery.data ?? []} />
      ) : null}
    </div>
  );
}
