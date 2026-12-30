import { useState } from "react";
import { useMutation, useQueryClient, type QueryKey, type UseQueryResult } from "@tanstack/react-query";
import { Loader2, type LucideIcon } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import type { Branch, BranchAssignment } from "@/api/services/branchService";
import { readDocumentError } from "@/api/services/documentApiError";
import { EmptyState, matchesSearch, QueryPanel, SearchBox } from "@/components/compras/DocumentScreen";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";

const FOREIGN_BRANCH_LABEL = "Sucursal de otra empresa";

export function BranchAssignmentPanel({
  title,
  icon: Icon,
  query,
  queryKey,
  branches,
  assign,
}: {
  title: string;
  icon: LucideIcon;
  query: UseQueryResult<BranchAssignment[]>;
  queryKey: QueryKey;
  branches: Branch[];
  assign: (id: number, branchId: number | null) => Promise<BranchAssignment>;
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const rows = (query.data ?? []).filter((row) => matchesSearch(search, row.label, row.detail));
  const options: SearchableOption<number>[] = branches.map((branch) => ({
    value: branch.id,
    label: branch.name,
    keywords: branch.code,
  }));

  const mutation = useMutation({
    mutationFn: ({ id, branchId }: { id: number; branchId: number | null }) => assign(id, branchId),
    onSuccess: (updated) => {
      queryClient.setQueryData<BranchAssignment[]>(queryKey, (current) =>
        current?.map((row) => (row.id === updated.id ? updated : row)),
      );
      toast.success(updated.branchId == null ? `${updated.label} quedó sin sucursal.` : `Sucursal de ${updated.label} actualizada.`);
    },
    onError: (error) => toast.error(readDocumentError(error, "No se pudo guardar la asignación.")),
  });

  const optionsFor = (row: BranchAssignment) =>
    row.branchId == null || options.some((option) => option.value === row.branchId)
      ? options
      : [...options, { value: row.branchId, label: FOREIGN_BRANCH_LABEL }];

  return (
    <section className="min-w-0 space-y-3" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Icon className="h-5 w-5 text-primary" aria-hidden />
          {title}
        </h2>
        <SearchBox value={search} onChange={setSearch} placeholder={`Buscar en ${title.toLowerCase()}`} />
      </div>
      <QueryPanel
        query={query}
        loadingLabel={`Cargando ${title.toLowerCase()}…`}
        errorLabel={`No se pudieron cargar ${title.toLowerCase()}.`}
        isEmpty={rows.length === 0}
        empty={<EmptyState message={search ? "Ningún resultado coincide con la búsqueda." : "No hay registros disponibles."} />}
      >
        <ul className="divide-y divide-border">
          {rows.map((row) => {
            const saving = mutation.isPending && mutation.variables?.id === row.id;
            return (
              <li key={row.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-medium">{row.label}</p>
                  {row.detail ? <p className="truncate text-xs text-muted-foreground">{row.detail}</p> : null}
                </div>
                <div className="flex items-center gap-2 sm:w-64 sm:shrink-0">
                  {saving ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-label="Guardando" /> : null}
                  <SearchableDropdown<number>
                    options={optionsFor(row)}
                    value={row.branchId ?? ""}
                    onValueChange={(value) => mutation.mutate({ id: row.id, branchId: value === "" ? null : value })}
                    placeholder="Sin sucursal"
                    emptyText="No hay sucursales."
                    clearable
                    disabled={mutation.isPending}
                    aria-label={`Sucursal de ${row.label}`}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </QueryPanel>
    </section>
  );
}
