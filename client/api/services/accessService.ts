import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";

const accessUrl = (suffix: string) => `${identityApiBase()}/auth/acl${suffix}`;

export interface MenuItem {
  id: number;
  key: string;
  label: string;
  parentKey: string | null;
  route: string | null;
  requiredPermission: string | null;
  requiredGroup: string | null;
  sortOrder: number;
  icon: string | null;
}

export interface AccessSnapshot {
  username: string;
  roles: string[];
  groups: string[];
  permissions: string[];
  menus: MenuItem[];
}

export const ACCESS_KEYS = {
  all: ["access"] as const,
  menus: (subject: string) => ["access", "menus", subject] as const,
  snapshot: (subject: string) => ["access", "snapshot", subject] as const,
};

export const ACCESS_STALE_MS = 5 * 60 * 1000;

/** El token se adjunta aquí porque el interceptor global se registra después del primer render. */
const authorized = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

export const AccessService = {
  visibleMenus: async (token: string): Promise<MenuItem[]> =>
    (await httpAuth.get<MenuItem[]>(accessUrl("/menus/visible"), authorized(token))).data,

  snapshot: async (token: string): Promise<AccessSnapshot> =>
    (await httpAuth.get<AccessSnapshot>(accessUrl("/access"), authorized(token))).data,
};
