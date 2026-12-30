import type { SearchableOption } from "@/components/ui/searchable-dropdown";
import { useQuery } from "@tanstack/react-query";
import { AclService, type CatalogOption, type IdentityUser } from "@/api/services/aclService";
import { CompanyService } from "@/api/services/companyService";

export const SECURITY_PATHS = {
  roles: "/identity/roles",
  permissions: "/identity/permissions",
  groups: "/identity/groups",
  sessions: "/identity/sessions",
  companies: "/identity/companies",
  companyMemberships: "/identity/companies/:companyId/memberships",
} as const;

export const companyMembershipsPath = (companyId: number) =>
  `${SECURITY_PATHS.companies}/${companyId}/memberships`;

export const securityKeys = {
  aclCatalog: ["security", "catalog", "acl"] as const,
  companyCatalog: ["security", "catalog", "company"] as const,
  permissions: ["security", "acl", "permissions"] as const,
  roles: ["security", "acl", "roles"] as const,
  groups: ["security", "acl", "groups"] as const,
  users: ["security", "users"] as const,
  sessions: ["security", "sessions"] as const,
  companies: ["security", "companies"] as const,
  company: (companyId: number) => ["security", "companies", companyId] as const,
  memberships: (companyId: number) => ["security", "memberships", "company", companyId] as const,
  userMemberships: (userId: number) => ["security", "memberships", "user", userId] as const,
  allMemberships: ["security", "memberships"] as const,
};

export const FIELD_LIMITS = {
  aclCode: 80,
  groupName: 120,
  model: 64,
  description: 255,
  legalName: 255,
  reason: 255,
} as const;

const CATALOG_STALE_TIME_MS = 10 * 60 * 1000;

export function useAclCatalog() {
  return useQuery({
    queryKey: securityKeys.aclCatalog,
    queryFn: AclService.catalog,
    staleTime: CATALOG_STALE_TIME_MS,
  });
}

export function useCompanyCatalog() {
  return useQuery({
    queryKey: securityKeys.companyCatalog,
    queryFn: CompanyService.catalog,
    staleTime: CATALOG_STALE_TIME_MS,
  });
}

export function toOptions(options: CatalogOption[] | undefined): SearchableOption<string>[] {
  return (options ?? []).map((option) => ({ value: option.code, label: option.label }));
}

export function optionLabel(options: CatalogOption[] | undefined, value: string | null | undefined) {
  if (!value) return "—";
  return options?.find((option) => option.code === value)?.label ?? value;
}

export function userLabel(user: IdentityUser | undefined, userId: number) {
  return user?.username ?? `Usuario #${userId}`;
}

export function toUserOptions(users: IdentityUser[]): SearchableOption<number>[] {
  return users.map((user) => ({
    value: user.id,
    label: user.email && user.email !== user.username ? `${user.username} (${user.email})` : user.username,
    keywords: user.email ?? undefined,
  }));
}

export function matchesSearch(term: string, values: Array<string | number | null | undefined>) {
  const query = term.trim().toLowerCase();
  if (!query) return true;
  return values.some((value) => value != null && String(value).toLowerCase().includes(query));
}

const dateTimeFormat = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateTimeFormat.format(date);
}
