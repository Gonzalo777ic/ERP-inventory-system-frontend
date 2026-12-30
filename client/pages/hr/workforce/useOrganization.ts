import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DepartmentService, PositionService, type Department, type Position } from "@/api/services/hrOrganizationService";
import type { SearchableOption } from "@/components/ui/searchable-dropdown";
import { useEmployees } from "./workforceUi";
import { WORKFORCE_KEYS } from "./workforcePaths";

export function useOrganization(companyId: number | null) {
  const queryClient = useQueryClient();
  const enabled = companyId != null;
  const departments = useQuery({
    queryKey: WORKFORCE_KEYS.departments(companyId),
    queryFn: () => DepartmentService.list(companyId as number),
    enabled,
  });
  const positions = useQuery({
    queryKey: WORKFORCE_KEYS.positions(companyId),
    queryFn: () => PositionService.list(companyId as number),
    enabled,
  });
  const employees = useEmployees(companyId);
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: WORKFORCE_KEYS.departments(companyId) }),
      queryClient.invalidateQueries({ queryKey: WORKFORCE_KEYS.positions(companyId) }),
    ]);
  return { departments, positions, employees, refresh };
}

export function departmentOptions(departments: Department[]): SearchableOption<number>[] {
  return departments.map((department) => ({ value: department.id, label: department.name, keywords: department.code }));
}

/** Departamentos que pueden ser superiores de `id` sin formar un ciclo. */
export function parentCandidates(departments: Department[], id: number | undefined) {
  if (id == null) return departments;
  const excluded = new Set<number>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const department of departments) {
      if (department.parentId != null && excluded.has(department.parentId) && !excluded.has(department.id)) {
        excluded.add(department.id);
        grew = true;
      }
    }
  }
  return departments.filter((department) => !excluded.has(department.id));
}

export function activeRef(departments: Department[], id: number | null | undefined) {
  return id != null && departments.some((department) => department.id === id) ? id : null;
}

export function positionWrite(position: Position, departments: Department[], employeeIds?: number[]) {
  return {
    code: position.code,
    name: position.name,
    departmentId: activeRef(departments, position.departmentId),
    employeeIds,
  };
}
