import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Archive, Building2, Network, Pencil, Plus, Users } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/api/http";
import { DepartmentService, PositionService, type Position } from "@/api/services/hrOrganizationService";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import OrganizationForm, { type OrganizationTarget } from "./OrganizationForm";
import PositionHoldersForm from "./PositionHoldersForm";
import { useOrganization } from "./useOrganization";
import { matches } from "./workforceFormat";
import { withCompany, WORKFORCE_PATHS } from "./workforcePaths";
import { CompanyPicker, ConfirmDialog, EmptyState, PageHeader, Panel, QueryGate, SearchBox, useCompany } from "./workforceUi";

type Kind = OrganizationTarget["kind"];

export default function OrganizationPage() {
  const scope = useCompany();
  const { companyId } = scope;
  const org = useOrganization(companyId);
  const [kind, setKind] = useState<Kind>("department");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<OrganizationTarget | null>(null);
  const [retiring, setRetiring] = useState<OrganizationTarget | null>(null);
  const [staffing, setStaffing] = useState<Position | null>(null);

  const departments = org.departments.data ?? [];
  const positions = org.positions.data ?? [];
  const names = new Map(departments.map((department) => [department.id, department.name]));
  const departmentName = (id: number | null) => (id == null ? undefined : names.get(id));
  const isDepartment = kind === "department";

  const retire = useMutation({
    mutationFn: (target: OrganizationTarget) =>
      target.kind === "department"
        ? DepartmentService.retire(target.row!.id)
        : PositionService.retire(target.row!.id),
    onSuccess: () => {
      toast.success("Registro dado de baja. El histórico se conserva.");
      setRetiring(null);
      void org.refresh();
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo dar de baja.")),
  });

  const rows: OrganizationTarget[] = isDepartment
    ? departments.map((row) => ({ kind: "department" as const, row }))
    : positions.map((row) => ({ kind: "position" as const, row }));
  const visible = rows.filter(({ row }) => matches(search, row?.code, row?.name));

  const saved = () => {
    setEditing(null);
    setStaffing(null);
    void org.refresh();
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader icon={Building2} title="Departamentos y puestos">
        <CompanyPicker scope={scope} />
        <SearchBox value={search} onChange={setSearch} label="Buscar por código o nombre" />
        <Button variant="outline" asChild>
          <Link to={withCompany(WORKFORCE_PATHS.orgChart, companyId)}>
            <Network className="h-5 w-5" />
            Ver organigrama
          </Link>
        </Button>
        <Button
          className="shadow-md"
          disabled={companyId == null || !org.departments.isSuccess}
          onClick={() => setEditing(kind === "department" ? { kind, row: null } : { kind, row: null })}
        >
          <Plus className="h-5 w-5" />
          {isDepartment ? "Nuevo departamento" : "Nuevo puesto"}
        </Button>
      </PageHeader>

      <Tabs value={kind} onValueChange={(value) => setKind(value as Kind)}>
        <TabsList>
          <TabsTrigger value="department">Departamentos</TabsTrigger>
          <TabsTrigger value="position">Puestos</TabsTrigger>
        </TabsList>
      </Tabs>

      <Panel>
        <QueryGate
          scope={scope}
          queries={[org.departments, org.positions, org.employees]}
          loadingLabel="Cargando organización…"
          errorTitle="No se pudo cargar la organización"
        >
          {visible.length === 0 ? (
            <EmptyState>
              {rows.length > 0
                ? "Ningún registro coincide con la búsqueda."
                : isDepartment
                  ? "Aún no hay departamentos en esta empresa."
                  : "Aún no hay puestos en esta empresa."}
            </EmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>{isDepartment ? "Depende de" : "Departamento"}</TableHead>
                  <TableHead>{isDepartment ? "Puestos" : "Ocupantes"}</TableHead>
                  <TableHead className="text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((target) => {
                  const row = target.row!;
                  return (
                    <TableRow key={row.id} className="transition-colors duration-150">
                      <TableCell className="font-medium">{row.code}</TableCell>
                      <TableCell>{row.name}</TableCell>
                      {target.kind === "department" ? (
                        <>
                          <TableCell>
                            {departmentName(target.row!.parentId) ?? "Empresa"}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {positions.filter((position) => position.departmentId === row.id).length}
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell>
                            {departmentName(target.row!.departmentId) ?? (
                              <span className="text-muted-foreground">Sin departamento</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <HolderCount position={target.row!} />
                          </TableCell>
                        </>
                      )}
                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          {target.kind === "position" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Asignar trabajadores"
                              aria-label={`Asignar trabajadores a ${row.name}`}
                              onClick={() => setStaffing(target.row)}
                            >
                              <Users className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Editar"
                            aria-label={`Editar ${row.name}`}
                            onClick={() => setEditing(target)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Dar de baja"
                            aria-label={`Dar de baja ${row.name}`}
                            className="text-destructive hover:text-destructive"
                            onClick={() => setRetiring(target)}
                          >
                            <Archive className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </QueryGate>
      </Panel>

      <Dialog open={editing != null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="rounded-xl sm:rounded-xl">
          <DialogHeader>
            <DialogTitle>
              {editing?.row ? "Editar" : "Nuevo"} {editing?.kind === "position" ? "puesto" : "departamento"}
            </DialogTitle>
            <DialogDescription>{scope.company?.legalName}</DialogDescription>
          </DialogHeader>
          {editing && companyId != null && (
            <OrganizationForm
              key={`${editing.kind}-${editing.row?.id ?? "new"}`}
              companyId={companyId}
              target={editing}
              departments={departments}
              onSaved={saved}
              onClose={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={staffing != null} onOpenChange={(open) => !open && setStaffing(null)}>
        <DialogContent className="rounded-xl sm:rounded-xl">
          <DialogHeader>
            <DialogTitle>Ocupantes de {staffing?.name}</DialogTitle>
            <DialogDescription>Los trabajadores asignados aparecen en el organigrama.</DialogDescription>
          </DialogHeader>
          {staffing && (
            <PositionHoldersForm
              key={staffing.id}
              position={staffing}
              positions={positions}
              departments={departments}
              employees={org.employees.data ?? []}
              onSaved={saved}
              onClose={() => setStaffing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={retiring != null}
        title="Dar de baja"
        description={
          <>
            ¿Confirmas la baja de <span className="font-medium">{retiring?.row?.name}</span>? Deja de aparecer en el
            listado vigente y el histórico se conserva. El código podrá reutilizarse.
          </>
        }
        confirmLabel="Dar de baja"
        pending={retire.isPending}
        onConfirm={() => retiring && retire.mutate(retiring)}
        onClose={() => setRetiring(null)}
      />
    </div>
  );
}

function HolderCount({ position }: { position: Position }) {
  const count = position.employeeIds?.length ?? 0;
  return count === 0 ? (
    <Badge variant="neutral">Vacante</Badge>
  ) : (
    <Badge variant="info" className="tabular-nums">{count}</Badge>
  );
}
