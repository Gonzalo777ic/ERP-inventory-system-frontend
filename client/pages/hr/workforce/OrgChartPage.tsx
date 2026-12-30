import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, ChevronDown, ChevronRight, Network, Settings2 } from "lucide-react";
import type { Department, Position } from "@/api/services/hrOrganizationService";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { EmployeeResponse } from "@/types/hr/employee";
import { activeRef, useOrganization } from "./useOrganization";
import { withCompany, WORKFORCE_PATHS } from "./workforcePaths";
import { CompanyPicker, EmptyState, PageHeader, Panel, QueryGate, useCompany } from "./workforceUi";

type Tree = {
  children: Map<number | null, Department[]>;
  positions: Map<number | null, Position[]>;
  employees: Map<number, EmployeeResponse>;
};

function group<T>(rows: T[], key: (row: T) => number | null) {
  const map = new Map<number | null, T[]>();
  [...rows].forEach((row) => {
    const id = key(row);
    map.set(id, [...(map.get(id) ?? []), row]);
  });
  return map;
}

const byName = <T extends { name: string }>(rows: T[]) => [...rows].sort((a, b) => a.name.localeCompare(b.name));

export default function OrgChartPage() {
  const scope = useCompany();
  const org = useOrganization(scope.companyId);
  const departments = org.departments.data;
  const positions = org.positions.data;
  const employees = org.employees.data;

  const tree = useMemo<Tree>(() => {
    const deps = byName(departments ?? []);
    return {
      children: group(deps, (department) => activeRef(deps, department.parentId)),
      positions: group(byName(positions ?? []), (position) => activeRef(deps, position.departmentId)),
      employees: new Map((employees ?? []).map((employee) => [employee.id, employee])),
    };
  }, [departments, positions, employees]);

  const assigned = new Set((positions ?? []).flatMap((position) => position.employeeIds ?? []));
  const unassigned = (employees ?? []).filter((employee) => !assigned.has(employee.id));
  const roots = tree.children.get(null) ?? [];
  const loose = tree.positions.get(null) ?? [];
  const managePath = withCompany(WORKFORCE_PATHS.organization, scope.companyId);

  return (
    <div className="p-6 space-y-6">
      <PageHeader icon={Network} title="Organigrama">
        <CompanyPicker scope={scope} />
        <Button variant="outline" asChild>
          <Link to={managePath}>
            <Settings2 className="h-5 w-5" />
            Gestionar estructura
          </Link>
        </Button>
      </PageHeader>

      <Panel>
        <QueryGate
          scope={scope}
          queries={[org.departments, org.positions, org.employees]}
          loadingLabel="Cargando organigrama…"
          errorTitle="No se pudo cargar el organigrama"
        >
          {roots.length === 0 && loose.length === 0 ? (
            <EmptyState>Crea departamentos y puestos para ver el organigrama.</EmptyState>
          ) : (
            <div className="overflow-x-auto p-6">
              <div className="flex min-w-max flex-col items-center">
                <div className="flex items-center gap-3 rounded-lg bg-primary px-6 py-4 text-primary-foreground shadow-md">
                  <Building2 className="h-6 w-6" aria-hidden />
                  <div>
                    <p className="font-bold">{scope.company?.legalName}</p>
                    <p className="text-sm tabular-nums opacity-90">
                      {assigned.size} de {employees?.length ?? 0} trabajadores ubicados
                    </p>
                  </div>
                </div>
                {roots.length > 0 && <Branch nodes={roots} tree={tree} />}
              </div>
              {(loose.length > 0 || unassigned.length > 0) && (
                <div className="mt-8 grid gap-6 border-t border-border pt-6 md:grid-cols-2">
                  {loose.length > 0 && (
                    <section className="space-y-3">
                      <h2 className="text-lg font-bold">Puestos sin departamento</h2>
                      <PositionList positions={loose} employees={tree.employees} />
                    </section>
                  )}
                  {unassigned.length > 0 && (
                    <section className="space-y-3">
                      <h2 className="text-lg font-bold">Trabajadores sin puesto</h2>
                      <ul className="space-y-1 text-sm text-muted-foreground">
                        {unassigned.map((employee) => (
                          <li key={employee.id}>{employee.displayName}</li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              )}
            </div>
          )}
        </QueryGate>
      </Panel>
    </div>
  );
}

function Branch({ nodes, tree }: { nodes: Department[]; tree: Tree }) {
  return (
    <div className="flex flex-col items-center">
      <span className="h-6 w-px bg-border" aria-hidden />
      <ul className="flex items-start">
        {nodes.map((node, index) => (
          <li key={node.id} className="relative flex flex-col items-center px-3">
            {nodes.length > 1 && (
              <span
                aria-hidden
                className={`absolute top-0 h-px bg-border ${index === 0 ? "left-1/2" : "left-0"} ${
                  index === nodes.length - 1 ? "right-1/2" : "right-0"
                }`}
              />
            )}
            <span className="h-6 w-px bg-border" aria-hidden />
            <DepartmentNode node={node} tree={tree} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function DepartmentNode({ node, tree }: { node: Department; tree: Tree }) {
  const [open, setOpen] = useState(true);
  const positions = tree.positions.get(node.id) ?? [];
  const children = tree.children.get(node.id) ?? [];
  const people = positions.reduce((sum, position) => sum + (position.employeeIds?.length ?? 0), 0);
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <>
      <section className="w-64 rounded-lg border border-border bg-background shadow-sm">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-start justify-between gap-2 rounded-lg p-3 text-left transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>
            <span className="block font-semibold">{node.name}</span>
            <span className="block text-xs text-muted-foreground tabular-nums">
              {node.code} · {people} {people === 1 ? "persona" : "personas"}
            </span>
          </span>
          <Chevron className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
        {open && (
          <div className="border-t border-border p-3">
            {positions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin puestos asignados.</p>
            ) : (
              <PositionList positions={positions} employees={tree.employees} />
            )}
          </div>
        )}
      </section>
      {open && children.length > 0 && <Branch nodes={children} tree={tree} />}
    </>
  );
}

function PositionList({ positions, employees }: { positions: Position[]; employees: Map<number, EmployeeResponse> }) {
  return (
    <ul className="space-y-3">
      {positions.map((position) => {
        const holders = position.employeeIds ?? [];
        return (
          <li key={position.id} className="text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{position.name}</span>
              {holders.length === 0 && <Badge variant="neutral">Vacante</Badge>}
            </div>
            {holders.length > 0 && (
              <ul className="mt-1 space-y-0.5 border-l border-border pl-3 text-muted-foreground">
                {holders.map((id) => (
                  <li key={id}>{employees.get(id)?.displayName ?? `Trabajador ${id}`}</li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
