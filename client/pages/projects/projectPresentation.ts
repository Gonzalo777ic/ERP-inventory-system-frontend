import { EmployeeService } from "@/api/services/employeeService";
import { LegalEntityService } from "@/api/services/legalEntityService";
import type { ProjectStatus, TaskStatus, TimesheetStatus } from "@/api/services/projectService";
import type { SearchableOption } from "@/components/ui/searchable-dropdown";
import type { EmployeeResponse } from "@/types/hr/employee";
import type { StatusView } from "../helpdesk/operationsFormat";
import { useLookup } from "../helpdesk/operationsLookups";

export const PROJECTS_KEY = ["projects"] as const;

export const PROJECT_STATUS: Record<ProjectStatus, StatusView> = {
  DRAFT: { label: "Borrador", tone: "neutral" },
  OPEN: { label: "En curso", tone: "info" },
  DONE: { label: "Completado", tone: "success" },
  CANCELLED: { label: "Cancelado", tone: "danger" },
};

export const TASK_STATUS: Record<TaskStatus, StatusView> = {
  TODO: { label: "Pendiente", tone: "neutral" },
  IN_PROGRESS: { label: "En progreso", tone: "warning" },
  DONE: { label: "Completada", tone: "success" },
  CANCELLED: { label: "Cancelada", tone: "danger" },
};

export const TIMESHEET_STATUS: Record<TimesheetStatus, StatusView> = {
  DRAFT: { label: "Borrador", tone: "neutral" },
  CONFIRMED: { label: "Confirmado", tone: "success" },
  CANCELLED: { label: "Anulado", tone: "danger" },
};

/** Reflejan las reglas de ProjectStatus; el backend las valida. */
export const allowsPlanning = (status: ProjectStatus) => status === "DRAFT" || status === "OPEN";
export const allowsWork = (status: ProjectStatus) => status === "OPEN";
export const isTaskOpen = (status: TaskStatus) => status === "TODO" || status === "IN_PROGRESS";

/** Los empleados se consultan por entidad legal; se reúnen para el selector. */
async function listAllEmployees(): Promise<EmployeeResponse[]> {
  const entities = await LegalEntityService.getAll();
  const groups = await Promise.all(entities.map((entity) => EmployeeService.list(entity.id)));
  return groups.flat();
}

const employeeOption = (employee: EmployeeResponse): SearchableOption<number> => ({
  value: employee.id,
  label: employee.displayName,
  keywords: employee.documentNumber,
});

export const useEmployeesLookup = () => useLookup(["operations", "employees"], listAllEmployees, employeeOption);
