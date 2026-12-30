import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { CompanyService } from "@/api/services/companyService";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import { readApiError } from "@/lib/apiError";
import { useActiveCompanyStore } from "@/store/activeCompany";
import { CrmField } from "./CrmUi";

const DIRECTORY_STALE_MS = 5 * 60 * 1000;
const UNASSIGNED = "Sin asignar";

export function useCrmAssignees(enabled = true) {
  const companyId = useActiveCompanyStore((state) => state.companyId);
  const query = useQuery({
    queryKey: ["crm-assignees", companyId],
    queryFn: CompanyService.members,
    enabled: enabled && companyId != null,
    staleTime: DIRECTORY_STALE_MS,
    retry: 1,
  });
  const options = useMemo<SearchableOption<number>[]>(
    () =>
      (query.data ?? []).map((member) => ({
        value: member.id,
        label: member.displayName || member.username,
        keywords: member.username,
      })),
    [query.data],
  );
  const names = useMemo(() => new Map(options.map((option) => [option.value, option.label])), [options]);
  const nameOf = (id: number | null | undefined) => (id == null ? UNASSIGNED : names.get(id) ?? `Usuario #${id}`);
  return { query, options, nameOf };
}

export function CrmAssigneeField({
  value,
  onChange,
  assigned,
  disabled,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  /** El backend conserva el responsable anterior si la edición envía null. */
  assigned: boolean;
  disabled: boolean;
}) {
  const { query, options, nameOf } = useCrmAssignees();
  const visible =
    value != null && !options.some((option) => option.value === value)
      ? [{ value, label: nameOf(value) }, ...options]
      : options;
  const hint = assigned ? "Puedes cambiar el responsable por otro usuario." : undefined;

  return (
    <CrmField id="crm-activity-assignee" label="Responsable" hint={hint}>
      <SearchableDropdown<number>
        id="crm-activity-assignee"
        options={visible}
        value={value}
        onValueChange={(next) => onChange(next === "" ? null : Number(next))}
        placeholder={query.isLoading ? "Cargando…" : UNASSIGNED}
        searchPlaceholder="Buscar usuario…"
        emptyText="No hay usuarios que coincidan."
        clearable={!assigned}
        disabled={disabled || query.isLoading}
      />
      {query.isError ? (
        <p className="text-xs text-destructive" role="alert">
          {readApiError(query.error, "No se pudieron cargar los usuarios.")}{" "}
          <button type="button" className="underline" onClick={() => void query.refetch()}>
            Reintentar
          </button>
        </p>
      ) : null}
    </CrmField>
  );
}
