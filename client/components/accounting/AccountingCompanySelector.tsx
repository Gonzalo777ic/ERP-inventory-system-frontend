import { Building2 } from "lucide-react";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { useAccountingCompany } from "./useAccountingCompany";

export function AccountingCompanySelector() {
  const { companies, companyId, select, companiesQuery } = useAccountingCompany();
  const options = companies.map((company) => ({
    value: company.id,
    label: company.taxId ? `${company.name} · ${company.taxId}` : company.name,
    keywords: company.taxId ?? undefined,
  }));

  let placeholder = "Selecciona una compañía";
  if (companiesQuery.isLoading) placeholder = "Cargando compañías…";
  if (companiesQuery.isError) placeholder = "Compañías no disponibles";

  return (
    <div className="flex w-full items-center gap-2 sm:w-80">
      <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
      <SearchableDropdown<number>
        options={options}
        value={companyId}
        onValueChange={(value) => {
          if (value !== "") select(value);
        }}
        placeholder={placeholder}
        searchPlaceholder="Buscar compañía o RUC…"
        emptyText="No hay compañías."
        disabled={options.length === 0}
        aria-label="Compañía"
      />
    </div>
  );
}
