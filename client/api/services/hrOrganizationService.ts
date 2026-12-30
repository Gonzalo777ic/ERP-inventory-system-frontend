import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";

export interface Department {
  id: number;
  companyId: number;
  code: string;
  name: string;
  parentId: number | null;
}

export interface DepartmentWrite {
  code: string;
  name: string;
  parentId: number | null;
}

export interface Position {
  id: number;
  companyId: number;
  code: string;
  name: string;
  departmentId: number | null;
  employeeIds: number[];
}

export interface PositionWrite {
  code: string;
  name: string;
  departmentId: number | null;
  /** Si se omite, se conservan los ocupantes actuales. */
  employeeIds?: number[];
}

function masterApi<T, W>(path: string) {
  const url = (suffix = "") => `${identityApiBase()}/hr/${path}${suffix}`;
  return {
    async list(companyId: number): Promise<T[]> {
      const response = await httpAuth.get<T[]>(url(), { params: { companyId } });
      return response.data;
    },
    async create(companyId: number, body: W): Promise<T> {
      const response = await httpAuth.post<T>(url(), { companyId, ...body });
      return response.data;
    },
    async update(id: number, body: W): Promise<T> {
      const response = await httpAuth.put<T>(url(`/${id}`), body);
      return response.data;
    },
    /** Baja lógica. El histórico se conserva. */
    async retire(id: number): Promise<void> {
      await httpAuth.delete(url(`/${id}`));
    },
  };
}

export const DepartmentService = masterApi<Department, DepartmentWrite>("departments");
export const PositionService = masterApi<Position, PositionWrite>("positions");
