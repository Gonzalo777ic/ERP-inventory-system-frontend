import { useEffect, type ReactNode } from "react";
import { Building2 } from "lucide-react";
import { BrandLoader } from "@/components/BrandLoader";
import { QueryErrorState } from "@/components/QueryErrorState";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { useActiveCompany, useMyCompanies } from "@/hooks/useActiveCompany";
import { useActiveCompanyStore } from "@/store/activeCompany";

/** Espera a resolver la compañía activa antes de montar pantallas que consultan datos. */
export function ActiveCompanyGate({ children }: { children: ReactNode }) {
  const { query, subject, hasToken } = useMyCompanies();
  const ready = useActiveCompanyStore((state) => state.subject === subject && subject !== "");
  const hydrate = useActiveCompanyStore((state) => state.hydrate);
  const clear = useActiveCompanyStore((state) => state.clear);

  useEffect(() => {
    if (query.data) hydrate(subject, query.data);
  }, [hydrate, query.data, subject]);

  useEffect(() => clear, [clear]);

  if (query.isError && !ready) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <QueryErrorState
          title="No se pudieron cargar tus compañías"
          error={query.error}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      </div>
    );
  }
  if (!hasToken) return <>{children}</>;
  if (!ready) return <BrandLoader label="Cargando compañía activa…" />;
  return <>{children}</>;
}

export function ActiveCompanySelector() {
  const { companyId, companies, switchCompany } = useActiveCompany();
  if (companies.length === 0) return null;

  return (
    <div className="flex min-w-0 items-center gap-2">
      <Building2 className="hidden h-5 w-5 shrink-0 text-primary sm:block" aria-hidden />
      <SearchableDropdown<number>
        aria-label="Compañía activa"
        className="w-36 md:w-56"
        options={companies.map((company) => ({
          value: company.companyId,
          label: company.legalName,
          keywords: company.membershipRole,
        }))}
        value={companyId}
        onValueChange={(value) => value !== "" && void switchCompany(value)}
        placeholder="Compañía"
        searchPlaceholder="Buscar compañía…"
        emptyText="No hay compañías que coincidan."
        disabled={companies.length === 1}
      />
    </div>
  );
}
