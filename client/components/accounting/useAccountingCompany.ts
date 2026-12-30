import { useQuery } from "@tanstack/react-query";
import { useScopedCompany } from "@/hooks/useActiveCompany";
import { AccountingService } from "@/api/services/accountingService";
import { ACCOUNTING_STALE_TIME_MS } from "./accountingFormat";

/** Compañía activa compartida por todas las pantallas de contabilidad. */
export function useAccountingCompany() {
  const companiesQuery = useQuery({
    queryKey: ["accounting-companies"],
    queryFn: () => AccountingService.listCompanies(),
    staleTime: ACCOUNTING_STALE_TIME_MS,
  });

  const { options: companies, companyId, select } = useScopedCompany(companiesQuery.data ?? []);
  return { companies, companyId, select, companiesQuery };
}

type ScopedOptions = {
  staleTime?: number;
  keepPrevious?: boolean;
};

/** Consulta contable acotada a la compañía activa. */
export function useAccountingQuery<T>(
  key: readonly unknown[],
  load: (companyId: number) => Promise<T>,
  { staleTime, keepPrevious = false }: ScopedOptions = {},
) {
  const { companyId, companiesQuery } = useAccountingCompany();
  const query = useQuery({
    queryKey: [key[0], companyId, ...key.slice(1)],
    queryFn: () => load(companyId as number),
    enabled: companyId != null,
    ...(staleTime === undefined ? {} : { staleTime }),
    placeholderData: keepPrevious
      ? (previous: T | undefined, previousQuery?: { queryKey: readonly unknown[] }) =>
          previousQuery?.queryKey[1] === companyId ? previous : undefined
      : undefined,
  });

  const source = companyId == null ? companiesQuery : query;
  return {
    data: companyId == null ? undefined : query.data,
    isLoading: source.isLoading,
    isError: source.isError,
    error: source.error,
    isFetching: source.isFetching,
    refetch: () => source.refetch(),
  };
}
