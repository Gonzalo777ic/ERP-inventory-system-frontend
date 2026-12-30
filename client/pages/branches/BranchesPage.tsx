import { useScopedCompany } from "@/hooks/useActiveCompany";
import { PermissionGuard } from "@/components/PermissionGuard";
import { PERMISSIONS } from "@/hooks/useAccess";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Archive, MapPin, Pencil, Plus, Users, Wallet, Warehouse } from "lucide-react";
import { BRANCH_KEYS, BranchService, type Branch, type BranchAssignment } from "@/api/services/branchService";
import { LegalEntityService } from "@/api/services/legalEntityService";
import {
  ConfirmActionDialog,
  DataPanel,
  EmptyState,
  LoadingState,
  MasterError,
  matchesSearch,
  QueryPanel,
  RowAction,
  ScreenDialog,
  ScreenHeader,
  SearchBox,
} from "@/components/compras/DocumentScreen";
import { Button } from "@/components/ui/button";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useConfirmedAction } from "@/hooks/useConfirmedAction";
import { MASTERS_STALE_MS } from "@/hooks/useProcurementMasters";
import { BranchAssignmentPanel } from "./BranchAssignmentPanel";
import { BranchForm } from "./BranchForm";

const UNKNOWN_COUNT = "—";

function countFor(rows: BranchAssignment[] | undefined, branchId: number): number | string {
  return rows ? rows.filter((row) => row.branchId === branchId).length : UNKNOWN_COUNT;
}

export default function BranchesPage() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ branch: Branch | null } | null>(null);

  const companiesQuery = useQuery({
    queryKey: ["legal-entities"],
    queryFn: LegalEntityService.getAll,
    staleTime: MASTERS_STALE_MS,
  });
  const { options: companies, companyId, select: setChosenCompany } = useScopedCompany(companiesQuery.data ?? []);
  const enabled = companyId != null;

  const branchesQuery = useQuery({
    queryKey: BRANCH_KEYS.list(companyId),
    queryFn: () => BranchService.list(companyId!),
    enabled,
  });
  const warehousesQuery = useQuery({
    queryKey: BRANCH_KEYS.warehouses(companyId),
    queryFn: () => BranchService.warehouses(companyId!),
    enabled,
  });
  const cashRegistersQuery = useQuery({
    queryKey: BRANCH_KEYS.cashRegisters(companyId),
    queryFn: () => BranchService.cashRegisters(companyId!),
    enabled,
  });
  const usersQuery = useQuery({ queryKey: BRANCH_KEYS.users, queryFn: BranchService.users, enabled });

  const branches = branchesQuery.data ?? [];
  const visible = branches.filter((branch) => matchesSearch(search, branch.code, branch.name, branch.address));

  const retirement = useConfirmedAction<"retire", Branch>({
    run: (_action, id) => BranchService.retire(id),
    invalidate: [BRANCH_KEYS.all],
    spec: (_action, branch) => ({
      title: `Dar de baja ${branch.name}`,
      description: "La sucursal dejará de estar disponible y su histórico se conservará.",
      confirmLabel: "Dar de baja",
      destructive: true,
      success: "Sucursal dada de baja.",
      failure: "No se pudo dar de baja la sucursal.",
    }),
  });

  const hasAssignments = (branchId: number) =>
    [warehousesQuery.data, cashRegistersQuery.data, usersQuery.data].some((rows) =>
      rows?.some((row) => row.branchId === branchId),
    );
  const assignmentsKnown = warehousesQuery.isSuccess && cashRegistersQuery.isSuccess && usersQuery.isSuccess;

  const retireLabel = (branch: Branch) => {
    if (!assignmentsKnown) return "Espera a que carguen las asignaciones para dar de baja";
    if (hasAssignments(branch.id)) return "Desvincula sus asignaciones antes de dar de baja";
    return `Dar de baja ${branch.name}`;
  };

  return (
    <div className="space-y-6 p-6">
      <ScreenHeader
        icon={MapPin}
        title="Sucursales"
        description="Administra las sucursales de cada empresa y asigna sus almacenes, cajas y usuarios."
        actions={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder="Buscar sucursal" />
            <PermissionGuard permission={PERMISSIONS.branchCreate}>
              <Button type="button" onClick={() => setEditing({ branch: null })} disabled={!enabled}>
                <Plus className="h-5 w-5" />
                Nueva sucursal
              </Button>
            </PermissionGuard>
          </>
        }
      />

      <MasterError query={companiesQuery} label="No se pudieron cargar las empresas." />
      {companiesQuery.isLoading ? (
        <DataPanel>
          <LoadingState label="Cargando empresas…" />
        </DataPanel>
      ) : null}
      {companiesQuery.isSuccess && companyId == null ? (
        <DataPanel>
          <EmptyState message="Registra una entidad legal antes de crear sucursales." />
        </DataPanel>
      ) : null}

      {companyId != null ? (
        <>
          <div className="max-w-sm">
            <SearchableDropdown<number>
              options={companies.map((company) => ({ value: company.id, label: company.legalName, keywords: company.taxId }))}
              value={companyId}
              onValueChange={(value) => value !== "" && setChosenCompany(value)}
              aria-label="Empresa"
            />
          </div>

          <QueryPanel
            query={branchesQuery}
            loadingLabel="Cargando sucursales…"
            errorLabel="No se pudieron cargar las sucursales."
            isEmpty={visible.length === 0}
            empty={
              <EmptyState
                message={search ? "Ninguna sucursal coincide con la búsqueda." : "Esta empresa aún no tiene sucursales."}
              />
            }
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Dirección</TableHead>
                  <TableHead className="text-right">Almacenes</TableHead>
                  <TableHead className="text-right">Cajas</TableHead>
                  <TableHead className="text-right">Usuarios</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((branch) => (
                  <TableRow key={branch.id}>
                    <TableCell className="font-medium">{branch.code}</TableCell>
                    <TableCell>{branch.name}</TableCell>
                    <TableCell className="text-muted-foreground">{branch.address ?? UNKNOWN_COUNT}</TableCell>
                    <TableCell className="text-right tabular-nums">{countFor(warehousesQuery.data, branch.id)}</TableCell>
                    <TableCell className="text-right tabular-nums">{countFor(cashRegistersQuery.data, branch.id)}</TableCell>
                    <TableCell className="text-right tabular-nums">{countFor(usersQuery.data, branch.id)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <RowAction icon={Pencil} label={`Editar ${branch.name}`} onClick={() => setEditing({ branch })} />
                      <PermissionGuard permission={PERMISSIONS.branchUnlink}>
                        <RowAction
                          icon={Archive}
                          label={retireLabel(branch)}
                          destructive
                          disabled={!assignmentsKnown || hasAssignments(branch.id)}
                          onClick={() => retirement.request("retire", branch)}
                        />
                      </PermissionGuard>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </QueryPanel>

          {branchesQuery.isSuccess ? (
            <div className="grid gap-6 xl:grid-cols-2">
              <BranchAssignmentPanel
                title="Almacenes"
                icon={Warehouse}
                query={warehousesQuery}
                queryKey={BRANCH_KEYS.warehouses(companyId)}
                branches={branches}
                assign={BranchService.assignWarehouse}
              />
              <BranchAssignmentPanel
                title="Cajas"
                icon={Wallet}
                query={cashRegistersQuery}
                queryKey={BRANCH_KEYS.cashRegisters(companyId)}
                branches={branches}
                assign={BranchService.assignCashRegister}
              />
              <BranchAssignmentPanel
                title="Usuarios"
                icon={Users}
                query={usersQuery}
                queryKey={BRANCH_KEYS.users}
                branches={branches}
                assign={BranchService.assignUser}
              />
            </div>
          ) : null}

          <ScreenDialog
            open={editing != null}
            onClose={() => setEditing(null)}
            title={editing?.branch ? "Editar sucursal" : "Nueva sucursal"}
            description="El código debe ser único entre las sucursales vigentes de la empresa."
          >
            <BranchForm companyId={companyId} branch={editing?.branch ?? null} onClose={() => setEditing(null)} />
          </ScreenDialog>
        </>
      ) : null}

      <ConfirmActionDialog {...retirement.dialog} />
    </div>
  );
}
