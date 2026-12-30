import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";

const aclUrl = (suffix: string) => `${identityApiBase()}/auth/acl${suffix}`;
const usersUrl = () => `${identityApiBase()}/auth/users`;

export interface CatalogOption {
  code: string;
  label: string;
}

export interface AclCatalog {
  apps: CatalogOption[];
  actions: CatalogOption[];
}

export interface UpdateAccessHolderInput {
  name: string;
  description?: string;
}

export interface AclPermission {
  id: number;
  code: string;
  app: string;
  model: string;
  action: string;
  description: string | null;
}

export interface AclRole {
  id: number;
  name: string;
  description: string | null;
  permissions: string[];
  systemRole: boolean;
}

export interface SecurityGroup {
  id: number;
  code: string;
  name: string;
  description: string | null;
  permissions: string[];
}

export interface IdentityUser {
  id: number;
  username: string;
  email: string | null;
  auth0Id: string | null;
  roles: string[];
  groups: string[];
  permissions: string[];
}

export interface CreatePermissionInput {
  app: string;
  model: string;
  action: string;
  description?: string;
}

export interface CreateRoleInput {
  name: string;
  description?: string;
  permissionCodes: string[];
}

export interface CreateSecurityGroupInput extends CreateRoleInput {
  code: string;
}

export { readApiError as readIdentityError } from "@/lib/apiError";

export const AclService = {
  async catalog(): Promise<AclCatalog> {
    const { data } = await httpAuth.get<AclCatalog>(aclUrl("/catalog"));
    return data;
  },

  /** Baja lógica en identidad. */
  async retirePermission(permissionId: number): Promise<void> {
    await httpAuth.delete(aclUrl(`/permissions/${permissionId}`));
  },

  async updateRole(roleId: number, input: UpdateAccessHolderInput): Promise<AclRole> {
    const { data } = await httpAuth.put<AclRole>(aclUrl(`/roles/${roleId}`), input);
    return data;
  },

  async updateGroup(groupId: number, input: UpdateAccessHolderInput): Promise<SecurityGroup> {
    const { data } = await httpAuth.put<SecurityGroup>(aclUrl(`/security-groups/${groupId}`), input);
    return data;
  },

  async listPermissions(): Promise<AclPermission[]> {
    const { data } = await httpAuth.get<AclPermission[]>(aclUrl("/permissions"));
    return data;
  },

  async createPermission(input: CreatePermissionInput): Promise<AclPermission> {
    const { data } = await httpAuth.post<AclPermission>(aclUrl("/permissions"), input);
    return data;
  },

  async listRoles(): Promise<AclRole[]> {
    const { data } = await httpAuth.get<AclRole[]>(aclUrl("/roles"));
    return data;
  },

  async createRole(input: CreateRoleInput): Promise<AclRole> {
    const { data } = await httpAuth.post<AclRole>(aclUrl("/roles"), input);
    return data;
  },

  async replaceRolePermissions(roleId: number, permissionCodes: string[]): Promise<AclRole> {
    const { data } = await httpAuth.put<AclRole>(aclUrl(`/roles/${roleId}/permissions`), {
      permissionCodes,
    });
    return data;
  },

  /** Baja lógica en identidad. */
  async retireRole(roleId: number): Promise<void> {
    await httpAuth.delete(aclUrl(`/roles/${roleId}`));
  },

  async listGroups(): Promise<SecurityGroup[]> {
    const { data } = await httpAuth.get<SecurityGroup[]>(aclUrl("/security-groups"));
    return data;
  },

  async createGroup(input: CreateSecurityGroupInput): Promise<SecurityGroup> {
    const { data } = await httpAuth.post<SecurityGroup>(aclUrl("/security-groups"), input);
    return data;
  },

  async replaceGroupPermissions(groupId: number, permissionCodes: string[]): Promise<SecurityGroup> {
    const { data } = await httpAuth.put<SecurityGroup>(
      aclUrl(`/security-groups/${groupId}/permissions`),
      { permissionCodes },
    );
    return data;
  },

  /** Baja lógica en identidad. */
  async retireGroup(groupId: number): Promise<void> {
    await httpAuth.delete(aclUrl(`/security-groups/${groupId}`));
  },

  async assignGroup(groupId: number, userId: number): Promise<IdentityUser> {
    const { data } = await httpAuth.post<IdentityUser>(
      aclUrl(`/security-groups/${groupId}/users/${userId}`),
    );
    return data;
  },

  async revokeGroup(groupId: number, userId: number): Promise<IdentityUser> {
    const { data } = await httpAuth.delete<IdentityUser>(
      aclUrl(`/security-groups/${groupId}/users/${userId}`),
    );
    return data;
  },

  async listUsers(): Promise<IdentityUser[]> {
    const { data } = await httpAuth.get<IdentityUser[]>(usersUrl());
    return data;
  },
};
