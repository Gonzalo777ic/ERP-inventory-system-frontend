import { useQuery } from "@tanstack/react-query";
import { BRANCH_KEYS, BranchService } from "@/api/services/branchService";
import { Label } from "@/components/ui/label";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { readRoles, useAuthStore } from "@/store/auth";
import { EmptyState, ErrorState, LoadingState } from "./CashUi";

const BRANCH_ADMIN_ROLE = "ROLE_ADMIN";

export function useCashRegisterBranches(companyId: number, open: boolean, registerId: number | null) {
  const user = useAuthStore((state) => state.user);
  const allowed = readRoles(user).includes(BRANCH_ADMIN_ROLE);
  const enabled = open && allowed;
  const branches = useQuery({ queryKey: BRANCH_KEYS.list(companyId), queryFn: () => BranchService.list(companyId), enabled });
  const warehouses = useQuery({
    queryKey: BRANCH_KEYS.warehouses(companyId),
    queryFn: () => BranchService.warehouses(companyId),
    enabled,
  });
  const assignments = useQuery({
    queryKey: BRANCH_KEYS.cashRegisters(companyId),
    queryFn: () => BranchService.cashRegisters(companyId),
    enabled: enabled && registerId != null,
  });
  const queries = registerId != null ? [branches, warehouses, assignments] : [branches, warehouses];
  const withWarehouse = new Set((warehouses.data ?? []).map((warehouse) => warehouse.branchId));
  return {
    allowed,
    branches: branches.data ?? [],
    hasWarehouse: (branchId: number) => withWarehouse.has(branchId),
    current: assignments.data?.find((row) => row.id === registerId)?.branchId ?? null,
    loading: queries.some((query) => query.isLoading),
    failed: queries.find((query) => query.isError) ?? null,
  };
}

export function CashRegisterBranchField({
  source,
  value,
  onChange,
}: {
  source: ReturnType<typeof useCashRegisterBranches>;
  value: number | "";
  onChange: (value: number | "") => void;
}) {
  if (!source.allowed) return null;
  const { failed } = source;
  return (
    <div className="space-y-2">
      <Label htmlFor="register-branch">Sucursal</Label>
      {source.loading ? (
        <LoadingState label="Cargando sucursales…" />
      ) : failed ? (
        <ErrorState error={failed.error} fallback="No se pudieron cargar las sucursales." onRetry={() => void failed.refetch()} />
      ) : source.branches.length === 0 ? (
        <EmptyState>La empresa no tiene sucursales registradas.</EmptyState>
      ) : (
        <>
          <SearchableDropdown<number>
            id="register-branch"
            clearable
            options={source.branches.map((branch) => ({
              value: branch.id,
              label: `${branch.code} · ${branch.name}${source.hasWarehouse(branch.id) ? "" : " (sin almacén)"}`,
              keywords: branch.code,
            }))}
            value={value}
            onValueChange={onChange}
            placeholder="Seleccionar sucursal…"
            searchPlaceholder="Código o nombre"
            emptyText="No hay sucursales que coincidan."
          />
          <p className="text-xs text-muted-foreground">
            {value === ""
              ? "El POS necesita una sucursal con almacén para descontar stock."
              : source.hasWarehouse(value)
                ? "El stock del POS se descontará del almacén de esta sucursal."
                : "Esta sucursal no tiene almacén. Asigna uno en Sucursales para cobrar en el POS."}
          </p>
        </>
      )}
    </div>
  );
}
