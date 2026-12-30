import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CompanyService } from "@/api/services/companyService";
import { confirmDiscardChanges } from "@/hooks/useUnsavedChanges";
import { useActiveCompanyStore } from "@/store/activeCompany";
import { useAuthStore } from "@/store/auth";

const MY_COMPANIES_KEY = "my-companies";
const MY_COMPANIES_STALE_MS = 5 * 60 * 1000;

export function useMyCompanies() {
  const token = useAuthStore((state) => state.token);
  const subject = useAuthStore((state) => String(state.user?.sub ?? state.user?.email ?? "session"));
  const query = useQuery({
    queryKey: [MY_COMPANIES_KEY, subject],
    queryFn: () => CompanyService.mine(token!),
    enabled: Boolean(token),
    staleTime: MY_COMPANIES_STALE_MS,
  });
  return { query, subject, hasToken: Boolean(token) };
}

export function useActiveCompany() {
  const queryClient = useQueryClient();
  const companyId = useActiveCompanyStore((state) => state.companyId);
  const companies = useActiveCompanyStore((state) => state.companies);
  const select = useActiveCompanyStore((state) => state.select);

  const switchCompany = useCallback(
    async (next: number) => {
      if (next === useActiveCompanyStore.getState().companyId) return;
      if (!(await confirmDiscardChanges())) return;
      const predicate = (query: { queryKey: readonly unknown[] }) => query.queryKey[0] !== MY_COMPANIES_KEY;
      await queryClient.cancelQueries({ predicate });
      select(next);
      await queryClient.resetQueries({ predicate });
    },
    [queryClient, select],
  );

  return {
    companyId,
    company: companies.find((item) => item.companyId === companyId) ?? null,
    companies,
    switchCompany,
  };
}

/** Restringe un selector local de empresa a las compañías del usuario y delega el cambio en la compañía activa. */
export function useScopedCompany<T extends { id: number }>(options: T[]) {
  const { companyId, companies, switchCompany } = useActiveCompany();
  const [fallback, setFallback] = useState<number | null>(null);
  if (companyId == null) {
    return { options, companyId: fallback ?? options[0]?.id ?? null, select: (id: number) => setFallback(id) };
  }
  const allowed = new Set(companies.map((company) => company.companyId));
  return {
    options: options.filter((option) => allowed.has(option.id)),
    companyId: companyId as number | null,
    select: (id: number) => void switchCompany(id),
  };
}
