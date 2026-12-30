import { identityApiBase, storeApiBase } from "../apiBases";
import { http } from "../http";
import { httpAuth } from "../httpAuth";
import { httpStore } from "../httpStore";

const BRANCHES_URL = "/inventory/branches";
const cashRegistersUrl = (suffix = "") => `${storeApiBase()}/treasury/cash-register-branches${suffix}`;
const usersUrl = (suffix = "") => `${identityApiBase()}/auth/user-branches${suffix}`;

export const BRANCH_KEYS = {
  all: ["branches"],
  list: (companyId: number | null) => ["branches", companyId],
  warehouses: (companyId: number | null) => ["branch-assignments", "warehouses", companyId],
  cashRegisters: (companyId: number | null) => ["branch-assignments", "cash-registers", companyId],
  users: ["branch-assignments", "users"],
};

export interface Branch {
  id: number;
  companyId: number;
  code: string;
  name: string;
  address: string | null;
}

export interface BranchInput {
  code: string;
  name: string;
  address: string | null;
}

/** Recurso de cualquier contexto que guarda una referencia a sucursal. */
export interface BranchAssignment {
  id: number;
  label: string;
  detail: string | null;
  branchId: number | null;
}

interface CodedResource {
  id: number;
  code: string;
  name: string;
  branchId: number | null;
}

interface UserResource {
  id: number;
  username: string;
  email: string;
  branchId: number | null;
}

const fromCoded = (row: CodedResource): BranchAssignment => ({
  id: row.id,
  label: row.name,
  detail: row.code,
  branchId: row.branchId,
});

const fromUser = (row: UserResource): BranchAssignment => ({
  id: row.id,
  label: row.username,
  detail: row.email === row.username ? null : row.email,
  branchId: row.branchId,
});

export const BranchService = {
  list: async (companyId: number): Promise<Branch[]> =>
    (await http.get<Branch[]>(BRANCHES_URL, { params: { companyId } })).data,

  create: async (companyId: number, input: BranchInput): Promise<Branch> =>
    (await http.post<Branch>(BRANCHES_URL, { companyId, ...input })).data,

  update: async (id: number, input: BranchInput): Promise<Branch> =>
    (await http.put<Branch>(`${BRANCHES_URL}/${id}`, input)).data,

  retire: async (id: number): Promise<void> => {
    await http.post(`${BRANCHES_URL}/${id}/retire`);
  },

  warehouses: async (companyId: number): Promise<BranchAssignment[]> =>
    (await http.get<CodedResource[]>(`${BRANCHES_URL}/warehouses`, { params: { companyId } })).data.map(fromCoded),

  assignWarehouse: async (id: number, branchId: number | null): Promise<BranchAssignment> =>
    fromCoded((await http.put<CodedResource>(`${BRANCHES_URL}/warehouses/${id}`, { branchId })).data),

  cashRegisters: async (companyId: number): Promise<BranchAssignment[]> =>
    (await httpStore.get<CodedResource[]>(cashRegistersUrl(), { params: { companyId } })).data.map(fromCoded),

  assignCashRegister: async (id: number, branchId: number | null): Promise<BranchAssignment> =>
    fromCoded((await httpStore.put<CodedResource>(cashRegistersUrl(`/${id}`), { branchId })).data),

  users: async (): Promise<BranchAssignment[]> => (await httpAuth.get<UserResource[]>(usersUrl())).data.map(fromUser),

  assignUser: async (id: number, branchId: number | null): Promise<BranchAssignment> =>
    fromUser((await httpAuth.put<UserResource>(usersUrl(`/${id}`), { branchId })).data),
};
